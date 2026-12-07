CREATE TABLE public.daily_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  day_index integer NOT NULL UNIQUE,
  title text NOT NULL,
  prompt text NOT NULL,
  sponsor_name text,
  sponsor_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.daily_challenges TO anon, authenticated;
GRANT ALL ON public.daily_challenges TO service_role;
ALTER TABLE public.daily_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active challenges are public" ON public.daily_challenges FOR SELECT TO anon, authenticated USING (is_active = true);

CREATE TABLE public.leaderboard_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name text NOT NULL,
  handle text NOT NULL UNIQUE,
  points integer NOT NULL DEFAULT 0,
  weekly_points integer NOT NULL DEFAULT 0,
  streak_days integer NOT NULL DEFAULT 0,
  rank_title text NOT NULL DEFAULT 'Fresh Meat',
  is_preview boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.leaderboard_players TO anon, authenticated;
GRANT ALL ON public.leaderboard_players TO service_role;
ALTER TABLE public.leaderboard_players ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Leaderboard is public" ON public.leaderboard_players FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL,
  starts_at timestamptz,
  ends_at timestamptz,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.seasons TO anon, authenticated;
GRANT ALL ON public.seasons TO service_role;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Seasons are public" ON public.seasons FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.shop_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  stars_price integer NOT NULL,
  badge text,
  sort_order integer NOT NULL DEFAULT 0,
  is_nft boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.shop_items TO anon, authenticated;
GRANT ALL ON public.shop_items TO service_role;
ALTER TABLE public.shop_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active shop items are public" ON public.shop_items FOR SELECT TO anon, authenticated USING (is_active = true);

CREATE TABLE public.reward_wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  wallet_address text,
  status text NOT NULL,
  putya_balance numeric NOT NULL DEFAULT 0,
  ton_balance numeric NOT NULL DEFAULT 0,
  public_note text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reward_wallets TO anon, authenticated;
GRANT ALL ON public.reward_wallets TO service_role;
ALTER TABLE public.reward_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reward wallet is public" ON public.reward_wallets FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.daily_challenges (slug, day_index, title, prompt) VALUES
  ('main-character', 0, 'Main character energy', 'Putya walked in and made the whole timeline wait. Caption her entrance.'),
  ('red-flag', 1, 'Red flag? That is couture.', 'Make a meme about the red flag you keep calling personality.'),
  ('group-chat', 2, 'Group chat courtroom', 'The chat has evidence. Putya has no regrets. Present your defense.'),
  ('soft-launch', 3, 'Soft launch, loud consequences', 'Turn your most chaotic almost-announcement into a meme.'),
  ('delulu', 4, 'Delulu with a skincare routine', 'Putya believes in you. Unfortunately. Caption the delusion.'),
  ('seen-at', 5, 'Left on seen. Chose violence.', 'Make the pettiest classy comeback the timeline has ever seen.'),
  ('blocklist', 6, 'The blocklist is a guest list', 'Who is getting denied at the velvet rope today? Make the meme.');

INSERT INTO public.leaderboard_players (display_name, handle, points, weekly_points, streak_days, rank_title) VALUES
  ('Sasha Slay', '@sashaslay', 18420, 4820, 19, 'Headliner'),
  ('Tonka', '@tonkaprincess', 16780, 4310, 15, 'Headliner'),
  ('Miss Andry', '@missandry', 14250, 3890, 12, 'Troublemaker'),
  ('Vera Vertigo', '@veravertigo', 11940, 3120, 10, 'Troublemaker'),
  ('Pixel Vixen', '@pixelvixen', 9680, 2650, 8, 'Scene Stealer'),
  ('Kat Catastrophe', '@katcatastrophe', 7420, 1980, 7, 'Scene Stealer'),
  ('Lola Loud', '@lolaloud', 5310, 1240, 5, 'Rising Chaos'),
  ('Mimi Mayhem', '@mimimayhem', 3850, 920, 3, 'Rising Chaos');

INSERT INTO public.seasons (slug, name, status, starts_at, description) VALUES
  ('season-zero', 'Season Zero: The Soft Launch', 'Pre-launch', '2026-12-07T00:00:00Z', 'Earn points, craft your Putya and climb Most Wanted before $putya launches.');

INSERT INTO public.shop_items (slug, name, description, category, stars_price, badge, sort_order, is_nft) VALUES
  ('red-carpet-templates', 'Red Carpet Meme Pack', 'Six premium caption layouts, velvet-rope frames and headline stickers.', 'Template pack', 99, 'BEST SELLER', 1, false),
  ('diamond-drama', 'Diamond Drama Outfit', 'A crystal-studded Putya look with a matching animated aura.', 'Outfit', 249, 'LIMITED', 2, true),
  ('afterparty-stickers', 'Afterparty Stickers', 'Twelve cheeky reaction stickers for your Telegram chaos.', 'Sticker pack', 149, NULL, 3, false),
  ('velvet-rope-boost', 'Velvet Rope Boost', 'A cosmetic profile boost with a gold Most Wanted frame for seven days.', 'Profile boost', 79, NULL, 4, false),
  ('cyber-putya', 'Cyber Putya Outfit', 'A neon visor collectible outfit from the future of bad decisions.', 'Outfit', 299, 'NFT AT LAUNCH', 5, true),
  ('courtroom-templates', 'Group Chat Courtroom', 'Evidence boards, verdict stamps and objection-ready meme layouts.', 'Template pack', 129, NULL, 6, false);

INSERT INTO public.reward_wallets (label, wallet_address, status, putya_balance, ton_balance, public_note) VALUES
  ('Putya Community Reward Wallet', NULL, 'Address revealed at launch', 0, 0, 'The dev buy starts the pool at launch. Eligible creator fees and app income then buy $putya for seasonal community rewards.');