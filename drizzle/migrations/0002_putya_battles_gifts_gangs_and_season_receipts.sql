ALTER TABLE public.point_events DROP CONSTRAINT point_events_action_check;
ALTER TABLE public.point_events ADD CONSTRAINT point_events_action_check CHECK (action IN ('meme','vote','share','invite','streak','battle_vote'));
ALTER TABLE public.spark_events DROP CONSTRAINT spark_events_kind_check;
ALTER TABLE public.spark_events ADD CONSTRAINT spark_events_kind_check CHECK (kind IN ('daily','render','refund','stars_pack','quest','chest'));

ALTER TABLE public.daily_challenges ADD COLUMN required_trait_slug text REFERENCES public.club_traits(slug);
ALTER TABLE public.daily_challenges ADD COLUMN bonus_sparks integer NOT NULL DEFAULT 2 CHECK (bonus_sparks > 0);

INSERT INTO public.club_traits (category, slug, name, prompt, rarity, is_starter, sort_order) VALUES
('outfit','velvet-villain','Velvet Villain','dramatic black velvet villain couture with hot-pink punk accents, glamorous and fully styled','common',false,7)
ON CONFLICT (slug) DO NOTHING;

UPDATE public.daily_challenges SET required_trait_slug = CASE slug
  WHEN 'main-character' THEN 'too-glam'
  WHEN 'red-flag' THEN 'pink-moto-jacket'
  WHEN 'group-chat' THEN 'left-on-seen'
  WHEN 'soft-launch' THEN 'tabloid-wall'
  WHEN 'delulu' THEN 'glitter-freckles'
  WHEN 'seen-at' THEN 'deal-with-it-shades'
  WHEN 'blocklist' THEN 'velvet-villain'
END;

CREATE TABLE public.battle_days (
  day date PRIMARY KEY,
  week_start date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','settled')),
  winner_entry_id uuid,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.battle_days TO anon, authenticated;
GRANT ALL ON public.battle_days TO service_role;
ALTER TABLE public.battle_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Battle days are public" ON public.battle_days FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.battle_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date NOT NULL REFERENCES public.battle_days(day) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  render_id uuid NOT NULL REFERENCES public.crafted_putyas(id) ON DELETE CASCADE,
  seed integer NOT NULL,
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  votes_received integer NOT NULL DEFAULT 0 CHECK (votes_received >= 0),
  eliminated boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (day, account_id),
  UNIQUE (day, render_id)
);
CREATE INDEX battle_entries_day_rank_idx ON public.battle_entries(day, wins DESC, votes_received DESC);
CREATE INDEX battle_entries_account_idx ON public.battle_entries(account_id, day DESC);
CREATE INDEX battle_entries_render_idx ON public.battle_entries(render_id);
GRANT SELECT ON public.battle_entries TO anon, authenticated;
GRANT ALL ON public.battle_entries TO service_role;
ALTER TABLE public.battle_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Battle entries are public" ON public.battle_entries FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.battle_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day date NOT NULL REFERENCES public.battle_days(day) ON DELETE CASCADE,
  round integer NOT NULL CHECK (round > 0),
  position integer NOT NULL CHECK (position > 0),
  left_entry_id uuid NOT NULL REFERENCES public.battle_entries(id) ON DELETE CASCADE,
  right_entry_id uuid REFERENCES public.battle_entries(id) ON DELETE CASCADE,
  winner_entry_id uuid REFERENCES public.battle_entries(id) ON DELETE CASCADE,
  vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
  target_votes integer NOT NULL DEFAULT 3 CHECK (target_votes = 3),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','complete')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (day, round, position)
);
CREATE INDEX battle_matches_left_idx ON public.battle_matches(left_entry_id);
CREATE INDEX battle_matches_right_idx ON public.battle_matches(right_entry_id);
CREATE INDEX battle_matches_winner_idx ON public.battle_matches(winner_entry_id);
CREATE INDEX battle_matches_open_idx ON public.battle_matches(day, status, round);
GRANT SELECT ON public.battle_matches TO anon, authenticated;
GRANT ALL ON public.battle_matches TO service_role;
ALTER TABLE public.battle_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Battle brackets are public" ON public.battle_matches FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.battle_votes (
  match_id uuid NOT NULL REFERENCES public.battle_matches(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  chosen_entry_id uuid NOT NULL REFERENCES public.battle_entries(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, account_id)
);
CREATE INDEX battle_votes_account_idx ON public.battle_votes(account_id, created_at DESC);
CREATE INDEX battle_votes_choice_idx ON public.battle_votes(chosen_entry_id);
GRANT ALL ON public.battle_votes TO service_role;
ALTER TABLE public.battle_votes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.battle_weeks (
  week_start date PRIMARY KEY,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','settled')),
  winner_account_id uuid REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  winner_render_id uuid REFERENCES public.crafted_putyas(id) ON DELETE CASCADE,
  total_wins integer NOT NULL DEFAULT 0,
  total_votes integer NOT NULL DEFAULT 0,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.battle_weeks TO anon, authenticated;
GRANT ALL ON public.battle_weeks TO service_role;
ALTER TABLE public.battle_weeks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Weekly battle results are public" ON public.battle_weeks FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.gift_prizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  period text NOT NULL CHECK (period IN ('daily','weekly')),
  period_key text NOT NULL,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  handle text NOT NULL DEFAULT '',
  render_id uuid REFERENCES public.crafted_putyas(id) ON DELETE SET NULL,
  gift_id text,
  gift_emoji text,
  stars_cost integer CHECK (stars_cost >= 0),
  upgrade_stars integer NOT NULL DEFAULT 0 CHECK (upgrade_stars >= 0),
  pay_for_upgrade boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','unfunded','sending','sent','failed','delivery_unknown')),
  failure_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE (period, period_key)
);
CREATE INDEX gift_prizes_account_idx ON public.gift_prizes(account_id, created_at DESC);
CREATE INDEX gift_prizes_delivery_idx ON public.gift_prizes(status, created_at);
GRANT SELECT ON public.gift_prizes TO anon, authenticated;
GRANT ALL ON public.gift_prizes TO service_role;
ALTER TABLE public.gift_prizes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gift vault winners are public" ON public.gift_prizes FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.daily_quest_states (
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  day date NOT NULL,
  required_trait_id uuid NOT NULL REFERENCES public.club_traits(id),
  completed_render_id uuid REFERENCES public.crafted_putyas(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, day)
);
CREATE INDEX daily_quest_states_trait_idx ON public.daily_quest_states(required_trait_id);
CREATE INDEX daily_quest_states_render_idx ON public.daily_quest_states(completed_render_id);
GRANT ALL ON public.daily_quest_states TO service_role;
ALTER TABLE public.daily_quest_states ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.streak_chest_opens (
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  day date NOT NULL,
  level integer NOT NULL CHECK (level BETWEEN 1 AND 7),
  sparks integer NOT NULL CHECK (sparks > 0),
  trait_id uuid REFERENCES public.club_traits(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, day)
);
GRANT ALL ON public.streak_chest_opens TO service_role;
ALTER TABLE public.streak_chest_opens ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.gangs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  tag text NOT NULL,
  motto text NOT NULL DEFAULT '',
  invite_code text NOT NULL UNIQUE DEFAULT ('GANG-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  owner_account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  points integer NOT NULL DEFAULT 0 CHECK (points >= 0),
  member_count integer NOT NULL DEFAULT 0 CHECK (member_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX gangs_name_lower_idx ON public.gangs(lower(name));
CREATE UNIQUE INDEX gangs_tag_lower_idx ON public.gangs(lower(tag));
CREATE INDEX gangs_owner_idx ON public.gangs(owner_account_id);
GRANT SELECT ON public.gangs TO anon, authenticated;
GRANT ALL ON public.gangs TO service_role;
ALTER TABLE public.gangs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Putya Gangs are public" ON public.gangs FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.gang_members (
  gang_id uuid NOT NULL REFERENCES public.gangs(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE UNIQUE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (gang_id, account_id)
);
CREATE INDEX gang_members_account_idx ON public.gang_members(account_id);
GRANT SELECT ON public.gang_members TO anon, authenticated;
GRANT ALL ON public.gang_members TO service_role;
ALTER TABLE public.gang_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Gang membership is public" ON public.gang_members FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.season_snapshots (
  season_id uuid NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  handle text NOT NULL DEFAULT '',
  points integer NOT NULL,
  rank integer NOT NULL,
  captured_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (season_id, account_id)
);
CREATE INDEX season_snapshots_account_idx ON public.season_snapshots(account_id);
GRANT SELECT ON public.season_snapshots TO anon, authenticated;
GRANT ALL ON public.season_snapshots TO service_role;
ALTER TABLE public.season_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Season point snapshots are public" ON public.season_snapshots FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.reward_wallet_topups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid NOT NULL REFERENCES public.reward_wallets(id) ON DELETE CASCADE,
  tx_hash text NOT NULL UNIQUE,
  asset text NOT NULL CHECK (asset IN ('PUTYA','TON')),
  amount numeric NOT NULL CHECK (amount > 0),
  source text NOT NULL,
  public_note text NOT NULL DEFAULT '',
  occurred_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reward_wallet_topups_wallet_idx ON public.reward_wallet_topups(wallet_id, occurred_at DESC);
GRANT SELECT ON public.reward_wallet_topups TO anon, authenticated;
GRANT ALL ON public.reward_wallet_topups TO service_role;
ALTER TABLE public.reward_wallet_topups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reward wallet top-ups are public" ON public.reward_wallet_topups FOR SELECT TO anon, authenticated USING (true);

UPDATE public.seasons SET status = 'Active', starts_at = '2026-12-07T00:00:00Z', ends_at = '2027-01-04T00:00:00Z', description = 'Four weeks of forging, battles and gangs. Closing points are snapshotted for the community-pool rules.' WHERE slug = 'season-zero';
INSERT INTO public.seasons (slug, name, status, starts_at, ends_at, description) VALUES
('season-one','Season One: Crown the Chaos','Upcoming','2027-01-04T00:00:00Z','2027-02-01T00:00:00Z','The next four-week club season. Points close into a public snapshot at the final UTC midnight.')
ON CONFLICT (slug) DO NOTHING;

CREATE OR REPLACE FUNCTION public.sync_gang_membership_totals()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid := COALESCE(NEW.gang_id, OLD.gang_id);
BEGIN
  UPDATE public.gangs g SET member_count = totals.members, points = totals.points
  FROM (SELECT count(*)::integer AS members, COALESCE(sum(a.points),0)::integer AS points FROM public.gang_members gm LEFT JOIN public.club_accounts a ON a.id = gm.account_id WHERE gm.gang_id = target) totals
  WHERE g.id = target;
  RETURN COALESCE(NEW, OLD);
END;
$$;
CREATE TRIGGER gang_members_sync_totals AFTER INSERT OR DELETE ON public.gang_members FOR EACH ROW EXECUTE FUNCTION public.sync_gang_membership_totals();

CREATE OR REPLACE FUNCTION public.sync_gang_points()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.gangs g SET points = totals.points
  FROM (SELECT COALESCE(sum(a.points),0)::integer AS points FROM public.gang_members gm JOIN public.club_accounts a ON a.id = gm.account_id WHERE gm.gang_id = g.id) totals
  WHERE EXISTS (SELECT 1 FROM public.gang_members gm WHERE gm.gang_id = g.id AND gm.account_id = NEW.id);
  RETURN NEW;
END;
$$;
CREATE TRIGGER club_accounts_sync_gang_points AFTER UPDATE OF points ON public.club_accounts FOR EACH ROW EXECUTE FUNCTION public.sync_gang_points();

CREATE OR REPLACE FUNCTION public.ensure_daily_quest(p_account uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; day_number integer; required public.club_traits; state public.daily_quest_states;
BEGIN
  day_number := mod(today - date '1970-01-01', 7);
  SELECT t.* INTO required FROM public.daily_challenges c JOIN public.club_traits t ON t.slug = c.required_trait_slug WHERE c.day_index = day_number AND c.is_active = true;
  IF required.id IS NULL THEN RAISE EXCEPTION 'Daily quest is unavailable'; END IF;
  INSERT INTO public.daily_quest_states (account_id, day, required_trait_id) VALUES (p_account, today, required.id) ON CONFLICT DO NOTHING RETURNING * INTO state;
  IF state.account_id IS NOT NULL THEN PERFORM public.grant_account_trait(p_account, required.id); END IF;
  SELECT * INTO state FROM public.daily_quest_states WHERE account_id = p_account AND day = today;
  RETURN jsonb_build_object('day', state.day, 'requiredTrait', to_jsonb(required), 'completedRenderId', state.completed_render_id, 'claimedAt', state.claimed_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_quest(p_account uuid, p_render uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; state public.daily_quest_states; required public.club_traits; dropped public.club_traits; event_id bigint; spark_id bigint;
BEGIN
  PERFORM public.ensure_daily_quest(p_account);
  SELECT * INTO state FROM public.daily_quest_states WHERE account_id = p_account AND day = today FOR UPDATE;
  IF state.claimed_at IS NOT NULL THEN RETURN jsonb_build_object('awarded',false); END IF;
  SELECT * INTO required FROM public.club_traits WHERE id = state.required_trait_id;
  IF NOT EXISTS (SELECT 1 FROM public.crafted_putyas r WHERE r.id = p_render AND r.account_id = p_account AND r.status = 'complete' AND r.created_at >= today::timestamptz AND r.created_at < (today + 1)::timestamptz AND EXISTS (SELECT 1 FROM jsonb_array_elements(r.recipe) piece WHERE piece->>'slug' = required.slug)) THEN
    RAISE EXCEPTION 'Forge a new Putya today using the required quest part';
  END IF;
  INSERT INTO public.point_events (account_id, action, reference, points) VALUES (p_account,'meme',today::text,250) ON CONFLICT DO NOTHING RETURNING id INTO event_id;
  IF event_id IS NULL THEN RAISE EXCEPTION 'Daily quest points were already claimed'; END IF;
  INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (p_account,'quest',today::text,2);
  UPDATE public.club_accounts SET points = points + 250, weekly_points = weekly_points + 250, sparks = sparks + 2 WHERE id = p_account;
  SELECT * INTO dropped FROM public.club_traits WHERE rarity = 'rare' ORDER BY random() LIMIT 1;
  PERFORM public.grant_account_trait(p_account, dropped.id);
  UPDATE public.daily_quest_states SET completed_render_id = p_render, claimed_at = now() WHERE account_id = p_account AND day = today;
  RETURN jsonb_build_object('awarded',true,'points',250,'sparks',2,'trait',to_jsonb(dropped));
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_daily_drama(p_account uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN NULL;
END;
$$;
COMMENT ON FUNCTION public.complete_daily_drama(uuid) IS 'DEPRECATED: replaced by recipe-checked claim_daily_quest; retained so old clients cannot claim unverified points.';

CREATE OR REPLACE FUNCTION public.open_streak_chest(p_account uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE account public.club_accounts; today date := (now() AT TIME ZONE 'utc')::date; chest public.streak_chest_opens; level integer; dropped public.club_traits;
BEGIN
  SELECT * INTO account FROM public.club_accounts WHERE id = p_account FOR UPDATE;
  IF account.id IS NULL OR account.last_visit_day <> today THEN RAISE EXCEPTION 'Check in today before opening the chest'; END IF;
  level := least(greatest(account.streak_days,1),7);
  INSERT INTO public.streak_chest_opens (account_id, day, level, sparks) VALUES (p_account,today,level,level) ON CONFLICT DO NOTHING RETURNING * INTO chest;
  IF chest.account_id IS NULL THEN RETURN jsonb_build_object('awarded',false,'level',level); END IF;
  INSERT INTO public.spark_events (account_id,kind,reference,amount) VALUES (p_account,'chest',today::text,level);
  UPDATE public.club_accounts SET sparks = sparks + level WHERE id = p_account;
  IF level >= 3 THEN
    SELECT * INTO dropped FROM public.club_traits WHERE rarity = CASE WHEN level = 7 THEN 'legendary' ELSE 'rare' END ORDER BY random() LIMIT 1;
    PERFORM public.grant_account_trait(p_account,dropped.id);
    UPDATE public.streak_chest_opens SET trait_id = dropped.id WHERE account_id = p_account AND day = today;
  END IF;
  RETURN jsonb_build_object('awarded',true,'level',level,'sparks',level,'trait',to_jsonb(dropped));
END;
$$;

CREATE OR REPLACE FUNCTION public.create_putya_gang(p_account uuid, p_name text, p_tag text, p_motto text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gang public.gangs; clean_name text := trim(p_name); clean_tag text := upper(trim(p_tag));
BEGIN
  IF EXISTS (SELECT 1 FROM public.gang_members WHERE account_id = p_account) THEN RAISE EXCEPTION 'Leave your current gang first'; END IF;
  IF char_length(clean_name) < 2 OR char_length(clean_name) > 24 THEN RAISE EXCEPTION 'Gang name must be 2–24 characters'; END IF;
  IF clean_tag !~ '^[A-Z0-9]{2,5}$' THEN RAISE EXCEPTION 'Gang tag must be 2–5 letters or numbers'; END IF;
  INSERT INTO public.gangs (name,tag,motto,owner_account_id) VALUES (clean_name,clean_tag,left(trim(p_motto),80),p_account) RETURNING * INTO gang;
  INSERT INTO public.gang_members (gang_id,account_id) VALUES (gang.id,p_account);
  SELECT * INTO gang FROM public.gangs WHERE id = gang.id;
  RETURN to_jsonb(gang);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_putya_gang(p_account uuid, p_invite_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gang public.gangs; existing uuid;
BEGIN
  SELECT gang_id INTO existing FROM public.gang_members WHERE account_id = p_account;
  SELECT * INTO gang FROM public.gangs WHERE invite_code = upper(trim(p_invite_code)) FOR UPDATE;
  IF gang.id IS NULL THEN RAISE EXCEPTION 'Gang invite not found'; END IF;
  IF existing = gang.id THEN RETURN to_jsonb(gang); END IF;
  IF existing IS NOT NULL THEN RAISE EXCEPTION 'Leave your current gang first'; END IF;
  IF gang.member_count >= 20 THEN RAISE EXCEPTION 'This gang already has 20 members'; END IF;
  INSERT INTO public.gang_members (gang_id,account_id) VALUES (gang.id,p_account);
  SELECT * INTO gang FROM public.gangs WHERE id = gang.id;
  RETURN to_jsonb(gang);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_putya_gang(p_account uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE membership public.gang_members; next_owner uuid;
BEGIN
  SELECT * INTO membership FROM public.gang_members WHERE account_id = p_account FOR UPDATE;
  IF membership.account_id IS NULL THEN RETURN false; END IF;
  UPDATE public.gangs SET owner_account_id = (SELECT account_id FROM public.gang_members WHERE gang_id = membership.gang_id AND account_id <> p_account ORDER BY joined_at LIMIT 1) WHERE id = membership.gang_id AND owner_account_id = p_account;
  DELETE FROM public.gang_members WHERE gang_id = membership.gang_id AND account_id = p_account;
  IF NOT EXISTS (SELECT 1 FROM public.gang_members WHERE gang_id = membership.gang_id) THEN DELETE FROM public.gangs WHERE id = membership.gang_id;
  ELSE
    SELECT account_id INTO next_owner FROM public.gang_members WHERE gang_id = membership.gang_id ORDER BY joined_at LIMIT 1;
    UPDATE public.gangs SET owner_account_id = next_owner WHERE id = membership.gang_id AND owner_account_id IS NULL;
  END IF;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.enter_daily_battle(p_account uuid, p_render uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; monday date := today - (extract(isodow from today)::integer - 1); entry_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.crafted_putyas WHERE id = p_render AND account_id = p_account AND status = 'complete' AND is_public = true AND image_path IS NOT NULL) THEN RAISE EXCEPTION 'Choose one of your completed club-shared renders'; END IF;
  INSERT INTO public.battle_days (day,week_start) VALUES (today,monday) ON CONFLICT DO NOTHING;
  INSERT INTO public.battle_entries (day,account_id,render_id,seed) VALUES (today,p_account,p_render,floor(random()*2000000000)) ON CONFLICT (day,account_id) DO NOTHING RETURNING id INTO entry_id;
  IF entry_id IS NULL THEN SELECT id INTO entry_id FROM public.battle_entries WHERE day = today AND account_id = p_account; END IF;
  RETURN entry_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_battle_bracket(p_day date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE current_round integer; entry_count integer; rec record; left_id uuid; pos integer; winners uuid[]; winner_id uuid; index_no integer;
BEGIN
  PERFORM 1 FROM public.battle_days WHERE day = p_day FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  SELECT count(*) INTO entry_count FROM public.battle_entries WHERE day = p_day;
  IF entry_count < 2 THEN RETURN; END IF;
  SELECT COALESCE(max(round),0) INTO current_round FROM public.battle_matches WHERE day = p_day;
  IF current_round = 0 THEN
    pos := 0; left_id := NULL;
    FOR rec IN SELECT id FROM public.battle_entries WHERE day = p_day ORDER BY seed, created_at, id LOOP
      pos := pos + 1;
      IF left_id IS NULL THEN left_id := rec.id;
      ELSE
        INSERT INTO public.battle_matches (day,round,position,left_entry_id,right_entry_id) VALUES (p_day,1,(pos+1)/2,left_id,rec.id);
        left_id := NULL;
      END IF;
    END LOOP;
    IF left_id IS NOT NULL THEN INSERT INTO public.battle_matches (day,round,position,left_entry_id,winner_entry_id,status,completed_at) VALUES (p_day,1,(pos+1)/2,left_id,left_id,'complete',now()); END IF;
  END IF;
  LOOP
    SELECT COALESCE(max(round),1) INTO current_round FROM public.battle_matches WHERE day = p_day;
    IF EXISTS (SELECT 1 FROM public.battle_matches WHERE day = p_day AND round = current_round AND status = 'open') THEN RETURN; END IF;
    SELECT array_agg(m.winner_entry_id ORDER BY e.seed,e.created_at,e.id) INTO winners FROM public.battle_matches m JOIN public.battle_entries e ON e.id = m.winner_entry_id WHERE m.day = p_day AND m.round = current_round;
    IF winners IS NULL OR array_length(winners,1) < 2 THEN RETURN; END IF;
    left_id := NULL; pos := 0;
    FOREACH winner_id IN ARRAY winners LOOP
      pos := pos + 1;
      IF left_id IS NULL THEN left_id := winner_id;
      ELSE
        INSERT INTO public.battle_matches (day,round,position,left_entry_id,right_entry_id) VALUES (p_day,current_round+1,(pos+1)/2,left_id,winner_id) ON CONFLICT DO NOTHING;
        left_id := NULL;
      END IF;
    END LOOP;
    IF left_id IS NOT NULL THEN INSERT INTO public.battle_matches (day,round,position,left_entry_id,winner_entry_id,status,completed_at) VALUES (p_day,current_round+1,(pos+1)/2,left_id,left_id,'complete',now()) ON CONFLICT DO NOTHING; END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_next_battle_match(p_account uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; match_id uuid;
BEGIN
  INSERT INTO public.battle_days (day,week_start) VALUES (today,today-(extract(isodow from today)::integer-1)) ON CONFLICT DO NOTHING;
  PERFORM public.ensure_battle_bracket(today);
  SELECT m.id INTO match_id FROM public.battle_matches m
  JOIN public.battle_entries l ON l.id = m.left_entry_id LEFT JOIN public.battle_entries r ON r.id = m.right_entry_id
  WHERE m.day = today AND m.status = 'open' AND l.account_id <> p_account AND (r.id IS NULL OR r.account_id <> p_account)
    AND NOT EXISTS (SELECT 1 FROM public.battle_votes v WHERE v.match_id = m.id AND v.account_id = p_account)
  ORDER BY m.round DESC, random() LIMIT 1;
  RETURN match_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.cast_battle_vote(p_account uuid, p_match uuid, p_choice uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.battle_matches; left_votes integer; right_votes integer; winner uuid; loser uuid; left_seed integer; right_seed integer; boost integer := 0; awarded integer;
BEGIN
  SELECT * INTO m FROM public.battle_matches WHERE id = p_match AND status = 'open' AND day = (now() AT TIME ZONE 'utc')::date FOR UPDATE;
  IF m.id IS NULL THEN RAISE EXCEPTION 'This match is already closed'; END IF;
  IF p_choice NOT IN (m.left_entry_id,m.right_entry_id) OR m.right_entry_id IS NULL THEN RAISE EXCEPTION 'Choose a Putya in this match'; END IF;
  IF EXISTS (SELECT 1 FROM public.battle_entries WHERE id IN (m.left_entry_id,m.right_entry_id) AND account_id = p_account) THEN RAISE EXCEPTION 'You cannot vote in your own match'; END IF;
  INSERT INTO public.battle_votes (match_id,account_id,chosen_entry_id) VALUES (p_match,p_account,p_choice) ON CONFLICT DO NOTHING RETURNING match_id INTO winner;
  IF winner IS NULL THEN RAISE EXCEPTION 'You already voted in this match'; END IF;
  IF EXISTS (SELECT 1 FROM public.gang_members WHERE account_id = p_account) THEN boost := 5; END IF;
  awarded := 25 + boost;
  INSERT INTO public.point_events (account_id,action,reference,points) VALUES (p_account,'battle_vote',p_match::text,awarded);
  UPDATE public.club_accounts SET points = points + awarded, weekly_points = weekly_points + awarded WHERE id = p_account;
  UPDATE public.battle_matches SET vote_count = vote_count + 1 WHERE id = m.id;
  UPDATE public.battle_entries SET votes_received = votes_received + 1 WHERE id = p_choice;
  SELECT count(*) FILTER (WHERE chosen_entry_id = m.left_entry_id), count(*) FILTER (WHERE chosen_entry_id = m.right_entry_id) INTO left_votes,right_votes FROM public.battle_votes WHERE match_id = m.id;
  m.vote_count := m.vote_count + 1;
  IF m.vote_count >= m.target_votes THEN
    SELECT seed INTO left_seed FROM public.battle_entries WHERE id = m.left_entry_id;
    SELECT seed INTO right_seed FROM public.battle_entries WHERE id = m.right_entry_id;
    winner := CASE WHEN left_votes > right_votes THEN m.left_entry_id WHEN right_votes > left_votes THEN m.right_entry_id WHEN left_seed <= right_seed THEN m.left_entry_id ELSE m.right_entry_id END;
    loser := CASE WHEN winner = m.left_entry_id THEN m.right_entry_id ELSE m.left_entry_id END;
    UPDATE public.battle_matches SET status = 'complete', winner_entry_id = winner, completed_at = now() WHERE id = m.id;
    UPDATE public.battle_entries SET wins = wins + 1 WHERE id = winner;
    UPDATE public.battle_entries SET eliminated = true WHERE id = loser;
    PERFORM public.ensure_battle_bracket(m.day);
  END IF;
  RETURN jsonb_build_object('points',awarded,'gangBoost',boost,'matchComplete',m.vote_count >= m.target_votes,'winnerEntryId',CASE WHEN m.vote_count >= m.target_votes THEN winner ELSE NULL END);
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_battle_results()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'utc')::date; current_week date := today-(extract(isodow from today)::integer-1); d record; w record; winner record; queen record; dropped public.club_traits; daily_count integer := 0; weekly_count integer := 0;
BEGIN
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
  INSERT INTO public.battle_weeks (week_start) SELECT DISTINCT week_start FROM public.battle_days ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('dailySettled',daily_count,'weeklySettled',weekly_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_expired_seasons()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s record; closed_count integer := 0;
BEGIN
  FOR s IN SELECT * FROM public.seasons WHERE ends_at IS NOT NULL AND ends_at <= now() AND status <> 'Closed' FOR UPDATE LOOP
    INSERT INTO public.season_snapshots (season_id,account_id,display_name,handle,points,rank)
    SELECT s.id,a.id,a.display_name,a.handle,a.points,row_number() OVER (ORDER BY a.points DESC,a.created_at,a.id)::integer FROM public.club_accounts a ORDER BY a.points DESC,a.created_at,a.id LIMIT 100 ON CONFLICT DO NOTHING;
    UPDATE public.seasons SET status = 'Closed' WHERE id = s.id;
    UPDATE public.seasons SET status = 'Active' WHERE starts_at <= now() AND ends_at > now() AND status = 'Upcoming';
    closed_count := closed_count + 1;
  END LOOP;
  RETURN closed_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.ensure_daily_quest(uuid),public.claim_daily_quest(uuid,uuid),public.complete_daily_drama(uuid),public.open_streak_chest(uuid),public.create_putya_gang(uuid,text,text,text),public.join_putya_gang(uuid,text),public.leave_putya_gang(uuid),public.enter_daily_battle(uuid,uuid),public.ensure_battle_bracket(date),public.get_next_battle_match(uuid),public.cast_battle_vote(uuid,uuid,uuid),public.settle_battle_results(),public.settle_expired_seasons() FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_daily_quest(uuid),public.claim_daily_quest(uuid,uuid),public.complete_daily_drama(uuid),public.open_streak_chest(uuid),public.create_putya_gang(uuid,text,text,text),public.join_putya_gang(uuid,text),public.leave_putya_gang(uuid),public.enter_daily_battle(uuid,uuid),public.ensure_battle_bracket(date),public.get_next_battle_match(uuid),public.cast_battle_vote(uuid,uuid,uuid),public.settle_battle_results(),public.settle_expired_seasons() TO service_role;
