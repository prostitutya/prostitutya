# Pump My Heart

## Experience
- Add a dedicated **Pump My Heart** screen to Putya’s Club, with a visible home entry and a compact Heart navigation item.
- Putya asks “Pump my heart?” alongside original-art-led heart imagery and a live Locket pulse. Keep the existing punk-glam identity and $putya’s separate pre-launch status.
- Make participation optional: swaps never earn leaderboard points or promise price increases, profits or rewards.

## Live Heart dashboard
- Pin every query and swap to Heart Locket’s supplied master contract: `EQBSgq-9i6aJhO1HKUK6BcrvuXIs5i4gN4_E2rukQ41gQtqq`.
- Show price, changes, liquidity, 24-hour buy/sell volume, holders, supply, market-cap/FDV labels, a price chart and recent available activity. Show the source and update time; unavailable data is never displayed as zero.
- Live research confirmed Heart Locket metadata and a STON.fi quote through swap.coffee. Its current liquidity is around $1,540, so expose low-liquidity and price-impact warnings. Provider verification labels disagree; do not present the token as audited or universally verified.

## Swaps
- Use swap.coffee’s aggregator for the best available quoted route across its supported pools, including STON.fi and DeDust where liquidity exists. Do not promise both exchanges have Locket pools or claim a globally guaranteed best price.
- Start with the native TON-chain asset → Locket. Use the provider’s current asset symbol rather than assuming its ticker.
- Include amount, balance, quote expiry, selected route, expected output, minimum received, slippage, fees/gas and price impact before a wallet confirmation.
- Refresh expired quotes; show wallet cancellation, submission, pending, confirmed, failed and partially refunded states. A wallet signature alone never counts as a completed swap.
- Funds stay in the player’s wallet; no auto-buying, custody or hidden platform fees.

## Existing Heart rewards and burns
- Track **Heart Locket’s existing distributions**, not a new Putya-funded pool.
- First identify and verify the actual distributor contracts, eligible payout assets and distribution rules. Show transaction-linked historical payouts only when their provenance is established; ordinary inbound transfers are not automatically rewards.
- Separate verifiable supply-reducing burns from tokens transferred to an inaccessible address, and explain the methodology. Do not calculate “burned” merely by subtracting circulating supply from total supply.
- If a rewards or burn source cannot be verified, show “Not verified” and hold that metric rather than inventing totals. No estimated personal entitlement or guaranteed yield.

## Technical approach
- Add a sixth TanStack content route using the shared shell and route-specific metadata.
- Use Worker-compatible server functions for validated public market reads and swap preparation, with bounded fetching and provider cache hints. Use swap.coffee’s current SDK where compatible, or its documented HTTP API; no need for three separate routing engines.
- Verify current transaction construction and result-tracking endpoints before wiring TON Connect. Lock output-token validation on the server, and validate route, wallet, amount and slippage inputs.
- Read public token and chain endpoints without keys where supported. If reliable rewards indexing needs additional service access, request that connection rather than embedding credentials.
- Keep existing points, Sparks, gallery and seasonal $putya reward rules unchanged.

## Verification
- Add focused tests for the pinned output contract, numeric/slippage validation, quote expiry, unavailable metrics and reward/burn classification.
- Exercise live data and a real quote through the UI, including error and cancellation states; verify mobile and desktop layouts.
- Do not spend funds during testing. End-to-end settlement and personal reward eligibility remain unverified until a real wallet transaction is explicitly authorized and completed.

## Dependency
Verified reward totals depend on identifying Heart’s real distribution contracts. The market dashboard and swap flow can proceed independently.