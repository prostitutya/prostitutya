CREATE TABLE public.club_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_user_id text NOT NULL UNIQUE,
  display_name text NOT NULL,
  handle text NOT NULL DEFAULT '',
  ton_address text UNIQUE,
  ton_chain text,
  points integer NOT NULL DEFAULT 0 CHECK (points >= 0),
  weekly_points integer NOT NULL DEFAULT 0 CHECK (weekly_points >= 0),
  streak_days integer NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
  last_visit_day date,
  sparks integer NOT NULL DEFAULT 0 CHECK (sparks >= 0),
  sparks_day date,
  referral_code text NOT NULL UNIQUE DEFAULT ('PUTYA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))),
  referred_by uuid REFERENCES public.club_accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.club_accounts TO service_role;
ALTER TABLE public.club_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.club_traits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('hair','outfit','makeup','accessory','background','vibe')),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  prompt text NOT NULL,
  rarity text NOT NULL CHECK (rarity IN ('common','rare','legendary')),
  is_starter boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.club_traits TO service_role;
ALTER TABLE public.club_traits ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.account_traits (
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  trait_id uuid NOT NULL REFERENCES public.club_traits(id) ON DELETE CASCADE,
  copies integer NOT NULL DEFAULT 1 CHECK (copies > 0),
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, trait_id)
);
GRANT ALL ON public.account_traits TO service_role;
ALTER TABLE public.account_traits ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.crafted_putyas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  request_id uuid NOT NULL UNIQUE,
  recipe jsonb NOT NULL,
  rarity text NOT NULL CHECK (rarity IN ('common','rare','legendary')),
  caption text NOT NULL DEFAULT '',
  prompt text NOT NULL DEFAULT '',
  image_path text,
  status text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating','complete','failed','refused')),
  is_public boolean NOT NULL DEFAULT false,
  vote_count integer NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
  refusal_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);
CREATE INDEX crafted_putyas_account_idx ON public.crafted_putyas(account_id, created_at DESC);
GRANT ALL ON public.crafted_putyas TO service_role;
ALTER TABLE public.crafted_putyas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.point_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('meme','vote','share','invite','streak')),
  reference text NOT NULL,
  points integer NOT NULL CHECK (points > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, action, reference)
);
GRANT ALL ON public.point_events TO service_role;
ALTER TABLE public.point_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.spark_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('daily','render','refund','stars_pack')),
  reference text NOT NULL,
  amount integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, kind, reference)
);
GRANT ALL ON public.spark_events TO service_role;
ALTER TABLE public.spark_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.wallet_challenges (
  payload text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.wallet_challenges TO service_role;
ALTER TABLE public.wallet_challenges ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.stars_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('spark_pack','shop_item')),
  reference text NOT NULL,
  stars_amount integer NOT NULL CHECK (stars_amount > 0),
  spark_amount integer NOT NULL DEFAULT 0 CHECK (spark_amount >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed')),
  telegram_payment_charge_id text UNIQUE,
  provider_payment_charge_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
GRANT ALL ON public.stars_purchases TO service_role;
ALTER TABLE public.stars_purchases ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.account_shop_items (
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  item_slug text NOT NULL,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, item_slug)
);
GRANT ALL ON public.account_shop_items TO service_role;
ALTER TABLE public.account_shop_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.community_renders (
  render_id uuid PRIMARY KEY REFERENCES public.crafted_putyas(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.club_accounts(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  handle text NOT NULL DEFAULT '',
  caption text NOT NULL DEFAULT '',
  rarity text NOT NULL,
  image_path text NOT NULL,
  vote_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.community_renders TO anon, authenticated;
GRANT ALL ON public.community_renders TO service_role;
ALTER TABLE public.community_renders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view shared Putya renders" ON public.community_renders FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Service role manages Putya render files" ON storage.objects FOR ALL TO service_role USING (bucket_id = 'putya-renders') WITH CHECK (bucket_id = 'putya-renders');

INSERT INTO public.club_traits (category, slug, name, prompt, rarity, is_starter, sort_order) VALUES
('hair','midnight-crown','Midnight Crown','glossy jet-black crown updo with dramatic sculpted volume', 'common', true, 1),
('hair','razor-bob','Razor Bob','sharp jet-black asymmetrical bob with punk precision', 'common', false, 2),
('hair','pink-streak-shag','Pink Streak Shag','tousled black shag haircut with vivid hot-pink streaks', 'common', false, 3),
('hair','chrome-ponytail','Chrome Ponytail','sleek high ponytail with metallic silver accents', 'rare', false, 4),
('hair','split-dye-cascade','Split-Dye Cascade','long dramatic split-dyed black and neon-pink waves', 'rare', false, 5),
('hair','cosmic-halo-updo','Cosmic Halo Updo','spectacular celestial black updo with glowing pink orbital rings', 'legendary', false, 6),
('outfit','studded-noir','Studded Noir','black punk high-fashion outfit with a studded choker and hoop earrings', 'common', true, 1),
('outfit','pink-moto-jacket','Pink Moto Jacket','hot-pink cropped moto jacket over a black glam punk look', 'common', false, 2),
('outfit','tabloid-tee','Tabloid Tee','bold graphic fashion tee with faux tabloid typography and black tailored layers', 'common', false, 3),
('outfit','mirrorball-couture','Mirrorball Couture','sparkling mirrorball-inspired structured couture jacket, fully styled and glamorous', 'rare', false, 4),
('outfit','cyber-faux-fur','Cyber Faux Fur','oversized neon-pink faux-fur coat with futuristic black styling', 'rare', false, 5),
('outfit','throne-room-couture','Throne Room Couture','extravagant black and hot-pink royal punk couture with sculptural shoulders', 'legendary', false, 6),
('makeup','hot-pink-wings','Hot-Pink Wings','vivid hot-pink eyeshadow and razor-sharp winged eyeliner', 'common', true, 1),
('makeup','graphic-liner','Graphic Liner','graphic black geometric eyeliner with polished glam skin', 'common', false, 2),
('makeup','glitter-freckles','Glitter Freckles','playful pink glitter freckles and glossy statement lips', 'common', false, 3),
('makeup','chrome-tears','Chrome Tears','editorial metallic silver tear accents with hot-pink eye makeup', 'rare', false, 4),
('makeup','neon-cut-crease','Neon Cut Crease','precision neon-pink and acid-green cut-crease editorial makeup', 'rare', false, 5),
('makeup','celestial-dollar-glam','Celestial Dollar Glam','celestial jeweled pink makeup with a tiny stylized dollar-sign forehead mark', 'legendary', false, 6),
('accessory','hoop-earrings','Hoop Earrings','bold silver hoop earrings and a sparkling studded choker', 'common', true, 1),
('accessory','deal-with-it-shades','Deal With It Shades','chunky black rectangular sunglasses with punk attitude', 'common', false, 2),
('accessory','sticker-stamp','Sticker Stamp','a playful MOST WANTED sticker-style graphic accent', 'common', false, 3),
('accessory','broken-halo','Broken Halo','tilted glowing golden broken halo with comic-book sparkle', 'rare', false, 4),
('accessory','acid-visor','Acid Visor','translucent acid-green cyber visor with neon reflections', 'rare', false, 5),
('accessory','crown-of-chaos','Crown of Chaos','extravagant jagged hot-pink and gold crown with lightning details', 'legendary', false, 6),
('background','pink-ring-studio','Pink Ring Studio','hot-pink circular neon frame over a black punk studio backdrop', 'common', true, 1),
('background','tabloid-wall','Tabloid Wall','layered monochrome faux tabloid posters and torn-paper textures', 'common', false, 2),
('background','grid-after-dark','Grid After Dark','black perspective grid with subtle hot-pink neon lines', 'common', false, 3),
('background','velvet-rope-neon','Velvet Rope Neon','exclusive nightclub entrance with velvet ropes and pink neon signage', 'rare', false, 4),
('background','acid-static','Acid Static','acid-green television static and electric comic-book halftone patterns', 'rare', false, 5),
('background','most-wanted-throne','Most Wanted Throne','theatrical pink throne room with a giant jagged MOST WANTED backdrop', 'legendary', false, 6),
('vibe','too-glam','Too Glam','confident mischievous expression and effortless main-character attitude', 'common', true, 1),
('vibe','booked-and-busy','Booked & Busy','unbothered self-assured pose with glamorous comic-book energy', 'common', false, 2),
('vibe','left-on-seen','Left On Seen','sly side-eye and a cheeky unbothered expression', 'common', false, 3),
('vibe','main-character-meltdown','Main-Character Meltdown','exaggerated theatrical dramatic pose with glamorous comic intensity', 'rare', false, 4),
('vibe','group-chat-guilty','Group-Chat Guilty','playful caught-in-the-act expression and mischievous comic energy', 'rare', false, 5),
('vibe','certified-bad-influence','Certified Bad Influence','commanding iconic pose with electric rebellious glam energy', 'legendary', false, 6);

CREATE OR REPLACE FUNCTION public.sync_club_leaderboard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.leaderboard_players (id, display_name, handle, points, weekly_points, streak_days, rank_title, is_preview)
  VALUES (NEW.id, NEW.display_name, CASE WHEN NEW.handle = '' THEN 'CLUB MEMBER' ELSE '@' || NEW.handle END, NEW.points, NEW.weekly_points, NEW.streak_days,
    CASE WHEN NEW.points >= 10000 THEN 'Putya Icon' WHEN NEW.points >= 1000 THEN 'Velvet Regular' ELSE 'First Flirt' END, false)
  ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, handle = EXCLUDED.handle, points = EXCLUDED.points,
    weekly_points = EXCLUDED.weekly_points, streak_days = EXCLUDED.streak_days, rank_title = EXCLUDED.rank_title, is_preview = false;
  RETURN NEW;
END;
$$;
CREATE TRIGGER club_accounts_sync_leaderboard AFTER INSERT OR UPDATE OF display_name, handle, points, weekly_points, streak_days ON public.club_accounts FOR EACH ROW EXECUTE FUNCTION public.sync_club_leaderboard();

CREATE OR REPLACE FUNCTION public.random_club_trait(p_category text DEFAULT NULL)
RETURNS public.club_traits LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE chosen_rarity text; roll double precision := random(); result public.club_traits;
BEGIN
  chosen_rarity := CASE WHEN roll < 0.80 THEN 'common' WHEN roll < 0.97 THEN 'rare' ELSE 'legendary' END;
  SELECT * INTO result FROM public.club_traits WHERE (p_category IS NULL OR category = p_category) AND rarity = chosen_rarity ORDER BY random() LIMIT 1;
  IF result.id IS NULL THEN SELECT * INTO result FROM public.club_traits WHERE (p_category IS NULL OR category = p_category) ORDER BY random() LIMIT 1; END IF;
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.grant_account_trait(p_account uuid, p_trait uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result public.club_traits;
BEGIN
  INSERT INTO public.account_traits (account_id, trait_id, copies) VALUES (p_account, p_trait, 1)
  ON CONFLICT (account_id, trait_id) DO UPDATE SET copies = public.account_traits.copies + 1;
  SELECT * INTO result FROM public.club_traits WHERE id = p_trait;
  RETURN to_jsonb(result);
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_telegram_account(p_telegram_user_id text, p_display_name text, p_handle text, p_referral_code text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE account public.club_accounts; referrer public.club_accounts; dropped public.club_traits; today date := (now() AT TIME ZONE 'utc')::date; new_streak integer; streak_drop jsonb;
BEGIN
  SELECT * INTO account FROM public.club_accounts WHERE telegram_user_id = p_telegram_user_id FOR UPDATE;
  IF account.id IS NULL THEN
    INSERT INTO public.club_accounts (telegram_user_id, display_name, handle, sparks, sparks_day, streak_days, last_visit_day)
    VALUES (p_telegram_user_id, left(p_display_name, 40), left(p_handle, 32), 3, today, 1, today) RETURNING * INTO account;
    INSERT INTO public.account_traits (account_id, trait_id) SELECT account.id, id FROM public.club_traits WHERE is_starter = true;
    INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (account.id, 'daily', today::text, 3);
  ELSE
    UPDATE public.club_accounts SET display_name = left(p_display_name, 40), handle = left(p_handle, 32), updated_at = now() WHERE id = account.id;
    IF account.last_visit_day IS DISTINCT FROM today THEN
      new_streak := CASE WHEN account.last_visit_day = today - 1 THEN account.streak_days + 1 ELSE 1 END;
      UPDATE public.club_accounts SET last_visit_day = today, sparks_day = today, sparks = sparks + 3, streak_days = new_streak,
        points = points + 50, weekly_points = weekly_points + 50 WHERE id = account.id;
      INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (account.id, 'daily', today::text, 3) ON CONFLICT DO NOTHING;
      INSERT INTO public.point_events (account_id, action, reference, points) VALUES (account.id, 'streak', today::text, 50) ON CONFLICT DO NOTHING;
      IF new_streak % 3 = 0 THEN
        dropped := public.random_club_trait(); streak_drop := public.grant_account_trait(account.id, dropped.id);
      END IF;
    END IF;
  END IF;
  SELECT * INTO account FROM public.club_accounts WHERE telegram_user_id = p_telegram_user_id;
  IF p_referral_code IS NOT NULL AND account.referred_by IS NULL THEN
    SELECT * INTO referrer FROM public.club_accounts WHERE referral_code = upper(p_referral_code) AND id <> account.id;
    IF referrer.id IS NOT NULL THEN
      INSERT INTO public.point_events (account_id, action, reference, points) VALUES (referrer.id, 'invite', account.id::text, 500) ON CONFLICT DO NOTHING;
      IF FOUND THEN
        UPDATE public.club_accounts SET referred_by = referrer.id WHERE id = account.id;
        UPDATE public.club_accounts SET points = points + 500, weekly_points = weekly_points + 500 WHERE id = referrer.id;
      END IF;
    END IF;
  END IF;
  SELECT * INTO account FROM public.club_accounts WHERE id = account.id;
  RETURN jsonb_build_object('account', to_jsonb(account), 'streakDrop', streak_drop);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_daily_share(p_account uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_id bigint; today date := (now() AT TIME ZONE 'utc')::date;
BEGIN
  INSERT INTO public.point_events (account_id, action, reference, points) VALUES (p_account, 'share', today::text, 100) ON CONFLICT DO NOTHING RETURNING id INTO event_id;
  IF event_id IS NOT NULL THEN UPDATE public.club_accounts SET points = points + 100, weekly_points = weekly_points + 100 WHERE id = p_account; RETURN true; END IF;
  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_daily_drama(p_account uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_id bigint; dropped public.club_traits; result jsonb; today date := (now() AT TIME ZONE 'utc')::date;
BEGIN
  INSERT INTO public.point_events (account_id, action, reference, points) VALUES (p_account, 'meme', today::text, 250) ON CONFLICT DO NOTHING RETURNING id INTO event_id;
  IF event_id IS NULL THEN RETURN NULL; END IF;
  UPDATE public.club_accounts SET points = points + 250, weekly_points = weekly_points + 250 WHERE id = p_account;
  dropped := public.random_club_trait(); result := public.grant_account_trait(p_account, dropped.id);
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION public.vote_for_putya(p_account uuid, p_render uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE event_id bigint;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.community_renders WHERE render_id = p_render AND account_id <> p_account) THEN RETURN false; END IF;
  INSERT INTO public.point_events (account_id, action, reference, points) VALUES (p_account, 'vote', p_render::text, 25) ON CONFLICT DO NOTHING RETURNING id INTO event_id;
  IF event_id IS NULL THEN RETURN false; END IF;
  UPDATE public.club_accounts SET points = points + 25, weekly_points = weekly_points + 25 WHERE id = p_account;
  UPDATE public.crafted_putyas SET vote_count = vote_count + 1 WHERE id = p_render;
  UPDATE public.community_renders SET vote_count = vote_count + 1 WHERE render_id = p_render;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.fuse_account_trait(p_account uuid, p_trait uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owned public.account_traits; old_trait public.club_traits; next_rarity text; dropped public.club_traits;
BEGIN
  SELECT * INTO owned FROM public.account_traits WHERE account_id = p_account AND trait_id = p_trait FOR UPDATE;
  IF owned.trait_id IS NULL OR owned.copies < 3 THEN RAISE EXCEPTION 'Three duplicate copies are required for fusion'; END IF;
  SELECT * INTO old_trait FROM public.club_traits WHERE id = p_trait;
  IF old_trait.rarity = 'legendary' THEN RAISE EXCEPTION 'Legendary parts are already fully fused'; END IF;
  next_rarity := CASE WHEN old_trait.rarity = 'common' THEN 'rare' ELSE 'legendary' END;
  IF owned.copies = 3 THEN DELETE FROM public.account_traits WHERE account_id = p_account AND trait_id = p_trait;
  ELSE UPDATE public.account_traits SET copies = copies - 3 WHERE account_id = p_account AND trait_id = p_trait; END IF;
  SELECT * INTO dropped FROM public.club_traits WHERE category = old_trait.category AND rarity = next_rarity ORDER BY random() LIMIT 1;
  RETURN public.grant_account_trait(p_account, dropped.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.begin_putya_forge(p_account uuid, p_request uuid, p_trait_ids uuid[], p_chaos boolean, p_caption text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE account public.club_accounts; existing public.crafted_putyas; recipe jsonb := '[]'::jsonb; piece jsonb; category_name text; selected_id uuid; top_rarity text := 'common'; rendered public.crafted_putyas;
BEGIN
  SELECT * INTO existing FROM public.crafted_putyas WHERE request_id = p_request;
  IF existing.id IS NOT NULL THEN IF existing.account_id <> p_account THEN RAISE EXCEPTION 'Request belongs to another account'; END IF; RETURN to_jsonb(existing); END IF;
  SELECT * INTO account FROM public.club_accounts WHERE id = p_account FOR UPDATE;
  IF account.id IS NULL THEN RAISE EXCEPTION 'Account not found'; END IF;
  IF account.sparks < 1 THEN RAISE EXCEPTION 'Not enough Sparks'; END IF;
  IF length(p_caption) > 42 THEN RAISE EXCEPTION 'Caption is too long'; END IF;
  FOREACH category_name IN ARRAY ARRAY['hair','outfit','makeup','accessory','background','vibe'] LOOP
    IF p_chaos THEN SELECT id INTO selected_id FROM public.random_club_trait(category_name);
    ELSE
      SELECT t.id INTO selected_id FROM public.club_traits t JOIN public.account_traits a ON a.trait_id = t.id
      WHERE a.account_id = p_account AND t.category = category_name AND t.id = ANY(p_trait_ids) AND a.copies > 0 LIMIT 1;
    END IF;
    IF selected_id IS NULL THEN RAISE EXCEPTION 'Select an owned part for every category'; END IF;
    SELECT jsonb_build_object('id', id, 'slug', slug, 'name', name, 'category', category, 'prompt', prompt, 'rarity', rarity) INTO piece FROM public.club_traits WHERE id = selected_id;
    recipe := recipe || jsonb_build_array(piece);
  END LOOP;
  SELECT CASE max(CASE WHEN value->>'rarity' = 'legendary' THEN 3 WHEN value->>'rarity' = 'rare' THEN 2 ELSE 1 END) WHEN 3 THEN 'legendary' WHEN 2 THEN 'rare' ELSE 'common' END INTO top_rarity FROM jsonb_array_elements(recipe);
  UPDATE public.club_accounts SET sparks = sparks - 1 WHERE id = p_account;
  INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (p_account, 'render', p_request::text, -1);
  INSERT INTO public.crafted_putyas (account_id, request_id, recipe, rarity, caption) VALUES (p_account, p_request, recipe, top_rarity, left(p_caption, 42)) RETURNING * INTO rendered;
  RETURN to_jsonb(rendered);
END;
$$;

CREATE OR REPLACE FUNCTION public.fail_putya_forge(p_account uuid, p_request uuid, p_reason text, p_refused boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE changed uuid;
BEGIN
  UPDATE public.crafted_putyas SET status = CASE WHEN p_refused THEN 'refused' ELSE 'failed' END, refusal_reason = left(p_reason, 240)
  WHERE account_id = p_account AND request_id = p_request AND status = 'generating' RETURNING id INTO changed;
  IF changed IS NOT NULL THEN
    INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (p_account, 'refund', p_request::text, 1) ON CONFLICT DO NOTHING;
    UPDATE public.club_accounts SET sparks = sparks + 1 WHERE id = p_account;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_putya_visibility(p_account uuid, p_render uuid, p_public boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.crafted_putyas SET is_public = p_public WHERE id = p_render AND account_id = p_account AND status = 'complete';
  IF NOT FOUND THEN RAISE EXCEPTION 'Completed render not found'; END IF;
  IF p_public THEN
    INSERT INTO public.community_renders (render_id, account_id, display_name, handle, caption, rarity, image_path, vote_count, created_at)
    SELECT r.id, a.id, a.display_name, a.handle, r.caption, r.rarity, r.image_path, r.vote_count, r.created_at FROM public.crafted_putyas r JOIN public.club_accounts a ON a.id = r.account_id WHERE r.id = p_render
    ON CONFLICT (render_id) DO NOTHING;
  ELSE DELETE FROM public.community_renders WHERE render_id = p_render; END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.fulfill_stars_purchase(p_purchase uuid, p_telegram_charge text, p_provider_charge text, p_amount integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE purchase public.stars_purchases;
BEGIN
  SELECT * INTO purchase FROM public.stars_purchases WHERE id = p_purchase FOR UPDATE;
  IF purchase.id IS NULL OR purchase.stars_amount <> p_amount THEN RETURN false; END IF;
  IF purchase.status = 'paid' THEN RETURN true; END IF;
  UPDATE public.stars_purchases SET status = 'paid', telegram_payment_charge_id = p_telegram_charge, provider_payment_charge_id = p_provider_charge, paid_at = now() WHERE id = purchase.id;
  IF purchase.kind = 'spark_pack' THEN
    INSERT INTO public.spark_events (account_id, kind, reference, amount) VALUES (purchase.account_id, 'stars_pack', purchase.id::text, purchase.spark_amount);
    UPDATE public.club_accounts SET sparks = sparks + purchase.spark_amount WHERE id = purchase.account_id;
  ELSE INSERT INTO public.account_shop_items (account_id, item_slug) VALUES (purchase.account_id, purchase.reference) ON CONFLICT DO NOTHING; END IF;
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.sync_telegram_account(text,text,text,text), public.record_daily_share(uuid), public.complete_daily_drama(uuid), public.vote_for_putya(uuid,uuid), public.fuse_account_trait(uuid,uuid), public.begin_putya_forge(uuid,uuid,uuid[],boolean,text), public.fail_putya_forge(uuid,uuid,text,boolean), public.set_putya_visibility(uuid,uuid,boolean), public.fulfill_stars_purchase(uuid,text,text,integer), public.random_club_trait(text), public.grant_account_trait(uuid,uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_telegram_account(text,text,text,text), public.record_daily_share(uuid), public.complete_daily_drama(uuid), public.vote_for_putya(uuid,uuid), public.fuse_account_trait(uuid,uuid), public.begin_putya_forge(uuid,uuid,uuid[],boolean,text), public.fail_putya_forge(uuid,uuid,text,boolean), public.set_putya_visibility(uuid,uuid,boolean), public.fulfill_stars_purchase(uuid,text,text,integer), public.random_club_trait(text), public.grant_account_trait(uuid,uuid) TO service_role;
