CREATE INDEX battle_weeks_winner_account_idx ON public.battle_weeks(winner_account_id);
CREATE INDEX battle_weeks_winner_render_idx ON public.battle_weeks(winner_render_id);
CREATE INDEX gift_prizes_render_idx ON public.gift_prizes(render_id);
CREATE INDEX streak_chest_trait_idx ON public.streak_chest_opens(trait_id);

CREATE OR REPLACE FUNCTION public.set_putya_visibility(p_account uuid, p_render uuid, p_public boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT p_public AND EXISTS (SELECT 1 FROM public.battle_entries WHERE render_id = p_render AND day = (now() AT TIME ZONE 'utc')::date) THEN
    RAISE EXCEPTION 'A daily battle entry stays public until the battle closes';
  END IF;
  UPDATE public.crafted_putyas SET is_public = p_public WHERE id = p_render AND account_id = p_account AND status = 'complete';
  IF NOT FOUND THEN RAISE EXCEPTION 'Completed render not found'; END IF;
  IF p_public THEN
    INSERT INTO public.community_renders (render_id, account_id, display_name, handle, caption, rarity, image_path, vote_count, created_at)
    SELECT r.id, a.id, a.display_name, a.handle, r.caption, r.rarity, r.image_path, r.vote_count, r.created_at FROM public.crafted_putyas r JOIN public.club_accounts a ON a.id = r.account_id WHERE r.id = p_render
    ON CONFLICT (render_id) DO NOTHING;
  ELSE DELETE FROM public.community_renders WHERE render_id = p_render; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_putya_visibility(uuid,uuid,boolean) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.set_putya_visibility(uuid,uuid,boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.leave_putya_gang(p_account uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE membership public.gang_members; next_owner uuid;
BEGIN
  SELECT * INTO membership FROM public.gang_members WHERE account_id = p_account FOR UPDATE;
  IF membership.account_id IS NULL THEN RETURN false; END IF;
  SELECT account_id INTO next_owner FROM public.gang_members WHERE gang_id = membership.gang_id AND account_id <> p_account ORDER BY joined_at LIMIT 1;
  IF next_owner IS NOT NULL THEN UPDATE public.gangs SET owner_account_id = next_owner WHERE id = membership.gang_id; END IF;
  DELETE FROM public.gang_members WHERE gang_id = membership.gang_id AND account_id = p_account;
  IF next_owner IS NULL THEN DELETE FROM public.gangs WHERE id = membership.gang_id; END IF;
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.leave_putya_gang(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.leave_putya_gang(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.settle_battle_results()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; current_week date := today-(extract(isodow from today)::integer-1); d record; w record; winner record; queen record; dropped public.club_traits; daily_count integer := 0; weekly_count integer := 0;
BEGIN
  INSERT INTO public.battle_weeks (week_start) SELECT DISTINCT week_start FROM public.battle_days ON CONFLICT DO NOTHING;
  FOR d IN SELECT * FROM public.battle_days WHERE day < today AND status = 'open' ORDER BY day FOR UPDATE LOOP
    SELECT e.* INTO winner FROM public.battle_entries e WHERE e.day = d.day ORDER BY e.wins DESC,e.votes_received DESC,e.seed,e.created_at LIMIT 1;
    IF winner.id IS NULL THEN UPDATE public.battle_days SET status = 'settled', settled_at = now() WHERE day = d.day; CONTINUE; END IF;
    UPDATE public.battle_days SET status = 'settled', winner_entry_id = winner.id, settled_at = now() WHERE day = d.day;
    SELECT * INTO dropped FROM public.club_traits WHERE rarity = 'rare' ORDER BY random() LIMIT 1;
    PERFORM public.grant_account_trait(winner.account_id,dropped.id);
    INSERT INTO public.gift_prizes (period,period_key,account_id,display_name,handle,render_id,pay_for_upgrade)
    SELECT 'daily',d.day::text,a.id,a.display_name,a.handle,winner.render_id,false FROM public.club_accounts a WHERE a.id = winner.account_id ON CONFLICT DO NOTHING;
    daily_count := daily_count + 1;
  END LOOP;
  FOR w IN SELECT * FROM public.battle_weeks WHERE week_start < current_week AND status = 'open' ORDER BY week_start FOR UPDATE LOOP
    SELECT e.account_id,sum(e.wins)::integer AS wins,sum(e.votes_received)::integer AS votes,(array_agg(e.render_id ORDER BY e.day DESC,e.created_at DESC))[1] AS render_id INTO queen
    FROM public.battle_entries e JOIN public.battle_days bd ON bd.day = e.day WHERE bd.week_start = w.week_start GROUP BY e.account_id ORDER BY wins DESC,votes DESC,max(e.day) DESC,min(e.seed) LIMIT 1;
    IF queen.account_id IS NULL THEN UPDATE public.battle_weeks SET status = 'settled',settled_at = now() WHERE week_start = w.week_start; CONTINUE; END IF;
    UPDATE public.battle_weeks SET status = 'settled',winner_account_id = queen.account_id,winner_render_id = queen.render_id,total_wins = queen.wins,total_votes = queen.votes,settled_at = now() WHERE week_start = w.week_start;
    SELECT * INTO dropped FROM public.club_traits WHERE rarity = 'legendary' ORDER BY random() LIMIT 1;
    PERFORM public.grant_account_trait(queen.account_id,dropped.id);
    INSERT INTO public.gift_prizes (period,period_key,account_id,display_name,handle,render_id,pay_for_upgrade)
    SELECT 'weekly',w.week_start::text,a.id,a.display_name,a.handle,queen.render_id,true FROM public.club_accounts a WHERE a.id = queen.account_id ON CONFLICT DO NOTHING;
    weekly_count := weekly_count + 1;
  END LOOP;
  RETURN jsonb_build_object('dailySettled',daily_count,'weeklySettled',weekly_count);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.settle_battle_results() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_battle_results() TO service_role;
