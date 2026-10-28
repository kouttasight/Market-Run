# OYA! Market Run monetisation plan

## 1. Validate the game first

Publish the upgraded game, test it on several actual phones, and use the owner dashboard to observe signed-in players, return visits and completed runs. Collect player feedback on controls, difficulty and session length. These counts exclude anonymous guests and are not a complete traffic analytics product. Avoid promising revenue before there is evidence of repeat play.

## 2. Start with optional cosmetics

My recommendation is a small supporter pack containing original outfits, board designs or market themes. Keep the core game free and keep character speed/collision rules equal. Offer a transparent purchase price and a way to restore purchased entitlements through the player's account. Existing earned-coin unlocks continue to work.

Before accepting money, add a server-owned purchase/entitlement ledger. The current cloud wallet supports casual gameplay and accepts validated client progress; it must not be treated as proof of a real-money entitlement. A payment integration should create an order server-side, verify its successful status, amount and currency, validate webhook signatures, and grant each order only once. Paystack describes [server-side payment verification](https://paystack.com/docs/payments/verify-payments/) and [webhooks](https://paystack.com/docs/payments/webhooks/). Choose a provider supported for your business location and account; do not expose secret keys in the HTML.

## 3. Consider optional rewarded ads

After gaining regular players, apply for a provider suitable for HTML5 games. Google H5 Games Ads supports interstitial and rewarded placements, but requires an approved AdSense account and a separate application; approval is not guaranteed. See [Google's H5 Games sign-up requirements](https://developers.google.com/ad-placement/docs/signup).

Keep rewarded ads opt-in, outside active gameplay, and offer a clearly described in-game reward. Add rewards only after a verified completion callback; handle no-fill, cancellation and network failure. Never show pretend advertising buttons. Limit interruptions and compare retention before and after introducing ads.

## 4. Add sponsorships later

Offer clearly labelled Nigerian market-themed sponsorships: an original shopfront, event or cosmetic. Obtain permission for any business trademarks and keep branding out of the player's reaction path. Agree campaign pricing and reporting only after you can measure real reach.

## 5. Prepare for operating costs

Budget for hosting, account emails, storage, notifications, payment fees, support and refunds. Check current provider pricing for your own plan and country before choosing prices. Establish clear purchase terms and privacy information appropriate to the actual services you enable. Get advice specific to your business where needed.

**Delivered now:** the game, account/leaderboard/statistics backend source, notification systems and this plan. **Not activated:** paid checkout, advertising, sponsors or a revenue dashboard. Those require your provider accounts, product/pricing choices and a separate integration/test pass.
