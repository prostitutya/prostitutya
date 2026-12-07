# Putya's real AI forge

## What changes

- Replace the local-only placeholder with a six-slot trait studio: hair, outfit, makeup, accessory, background and vibe. Include a varied catalog of common, rare and legendary parts, owned-part picking, a server-rolled chaos recipe, collection counts and duplicate fusion.
- Generate each selected recipe with Lovable's built-in image editor and the original Putya artwork as its visual reference. Save each finished image permanently in the player's gallery, show rarity glow frames, and keep TON minting marked as a future option.
- Add verified Telegram accounts and signed TON wallet linking. Store points, referrals, streaks, traits and renders on the server. Move leaderboard standings and point awards to trusted server actions with duplicate-event protection.
- Add Sparks: 3 free each UTC day, 1 per render, and Stars packs of 10 for 25 Stars, 25 for 50 Stars, or 60 for 100 Stars. Credit purchases only after Telegram confirms payment through a secure webhook.
- Keep Putya cheeky and glam, never explicit. Use fixed safe trait prompts, reject unsafe custom captions, and record refused or failed generations without charging the final render.
- Update Club, Forge, Most Wanted, Shop and Rewards so they read the same live account instead of device-only scores.

## Technical approach

- Add private account, trait-inventory, render, points, Sparks and payment tables. Only verified server handlers can mutate them; public reads expose leaderboard-safe fields only.
- Verify Telegram `initData` with the bot token on every account action. Link TON wallets with TonConnect proof signatures and server-generated challenges.
- Use `openai/gpt-image-2.5-sunburst` through `@lovable.dev/ai-gateway`; generate on explicit user action, store results in private backend storage, and serve images only to their owner.
- Add focused tests for rarity, fusion, daily Spark grants, points idempotency, pack prices and prompt safety. Verify sign-in states, forge, gallery, leaderboard and Stars checkout in the browser.

## Notes

- A real AI render requires 1 Spark and may take a little while. Existing local points remain clearly separate and are not silently converted into trusted seasonal points.
- Real Stars fulfillment needs the deployed Telegram webhook; checkout can be tested before a live payment is completed.
