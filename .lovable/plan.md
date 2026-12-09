# Putya's Club: forge, battle, gift, climb, recruit

## Connected game loop
- Add a Battle arena where verified players enter a club-shared AI Putya, swipe through head-to-head matches and earn trusted vote points.
- Run server-seeded daily brackets, award rare traits to daily winners and crown a weekly Queen from verified battle results. Add battle-specific share cards.
- Replace the click-to-claim daily drama with recipe-checked daily quests: the right forged trait earns bonus Sparks and a rare part.
- Add a daily streak chest whose rewards grow through seven consecutive days and reset after a missed day.

## Real Telegram Gifts
- Read Telegram's live gift catalog and bot Stars balance through the existing Putya bot connection.
- Daily winners receive an available regular gift with a Putya message; the weekly Queen uses `sendGift` with `pay_for_upgrade: true`.
- Send only when the immediately checked balance covers the gift plus any prepaid upgrade. Record pending, unfunded, sent and failed delivery states without inventing values or receipts.
- Add a public Gift Vault showing upcoming catalog prizes, funding status and past winners. The current bot balance is 0 Stars, so unfunded is the truthful initial state.

## Gangs and viral sharing
- Add player-created Putya Gangs, invite codes, membership limits, squad standings and a gang bonus on battle-vote points.
- Add Telegram inline-share support and a normal share fallback; Telegram reports inline mode is currently disabled on the bot, so native inline results also require that bot setting to be enabled.
- Generate downloadable Telegram Story and X cards with the player's referral link, plus Telegram story sharing when the client supports it.

## Polish and trust
- Add a three-step first-time intro, optional sound, haptics, fullscreen, home-screen installation metadata and richer forge/battle motion. No offline service worker.
- Expand Rewards with real season start/end dates, automatic end-of-season points snapshots, live wallet data when an address exists and a complete public top-up ledger. Keep unavailable wallet data empty rather than fabricated.
- No admin panel and no unsolicited bot notification pings.

## Technical work and verification
- Create server-owned tables, grants, policies, functions and scheduled settlement for battles, gifts, quests, chests, gangs and season snapshots.
- Keep all scoring, rarity, winner selection and gift delivery on the server; verify Telegram identity on every player action.
- Add focused tests for voting limits, quest matching, chest resets, gang boosts, gift affordability and season dates.
- Exercise the loop against temporary backend accounts, run the project tests, check desktop/mobile browser flows and fix any existing preview errors before committing.
