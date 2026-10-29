# MARKET RUN
## Run the Streets. Rule the Market.

**Live on Cloudflare: https://market-run.ajayikk2323.workers.dev/** The latest realistic Okada artwork is included. Existing player records have been migrated; see CLOUDFLARE-MIGRATION.md for account recovery and verification details.

An original Nigerian market endless runner with restored detailed perspective scenery, animated character artwork, pooled market blocks, three lanes, coins, power-ups, missions, My Stall, daily rewards, live Nigerian radio and registered player rankings.

## Live game and deployment

Use https://market-run.ajayikk2323.workers.dev/ for the complete game. The original https://marketrun.netlify.app/ project and its data remain as the migration backup. Existing players need their recovery code to create a passkey on the new domain.

The complete source includes Cloudflare and legacy Netlify server adapters. A static HTML upload does not deploy secure account and radio functions. Do not replace production with the visual preview fixture.

Install Node.js 22.12 or later, then run `npm ci`, `npm run build`, `npm test` and `npx wrangler deploy`. Keep the existing Worker, database binding and canonical origin. No private credentials are included in source. GitHub checks changes automatically; automatic publication requires the separate Cloudflare GitHub connection.

## Accounts and progress

Registration is required before a run. New players choose a unique username and create a device passkey; email registration has been removed. Keep the displayed recovery code somewhere private: it is needed if all copies of the passkey are lost. Passkey sign-in requires HTTPS and a compatible browser/device. The game cannot create or confirm the device credential on your behalf.

Existing authenticated legacy sessions can connect a passkey while retaining their account ID and progress. Email/password sign-in and email recovery forms are removed. Existing registered accounts are added to the ranking index, including accounts with no completed runs. Original progress records and local save keys are retained. An empty cloud account can import a saved device profile; conflicting saves require a choice, never a silent combination of wallets.

Completed runs are validated on the server by replaying the recorded inputs with the server-issued seed and the same game simulation. Rankings show Top 100, all players in pages of 25, username search, own rank and registered-player count. Ties use score, registration time and stable account ID. Existing verified best scores are retained. This is a casual game service, not a cheat-proof competitive platform; client profile economics and bot-assisted play remain outside replay validation.

## Editing

- game.html: authoritative state, movement, collisions, input queue, UI, progression and legacy save compatibility.
- client/scene3d.js: retired experimental renderer, retained as source history; it is not loaded by the current build.
- client/online.js: mandatory account UI, cloud saves, rankings, inbox and owner controls.
- server/registration.mjs: passkeys, unique usernames, sessions, recovery, indexed rankings.
- server/core.mjs and server/replay.mjs: game API, revision checks, run validation and rewards.
- client/radio.js, client/radio-player.mjs and server/radio.mjs: live radio interface and secure catalogue proxy.
- scripts/build.mjs: browser bundles and the shared server simulation. Rebuild after editing game.html.
- tests: automated gameplay, accounts, saves, replay, radio and notification regressions.

The legacy internal names `OyaGame`, `oya-market-profiles-v1` and `oya-market-run-v1` intentionally remain for compatibility. Public branding is MARKET RUN.

## Server settings

Radio and VAPID notification settings are installed as Cloudflare Worker secrets. Preserve NIGERIAN_RADIO_API_KEY, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT. Never put private keys in HTML or commit them.

For owner-only statistics and announcements, set OWNER_USER_ID to the owner's registered account ID, or retain a trusted Identity admin role. Public usernames never grant owner permissions. The registered-player count is visible in the leaderboard; owner activity figures are separate from anonymous website analytics.

Push requires explicit player permission, HTTPS and browser support. Some phones require installing the game to the home screen first. The in-game inbox works independently. Real OS push delivery and passkey prompts must be confirmed on the intended devices.

## Verification and limits

Automated checks cover state transitions, four swipe directions, input isolation, restart, paused timers, obstacle fairness, jetpack landing, skill expiry, duplicate purchases/rewards, old saves, cloud conflicts, authenticated requests, replay rejection, username uniqueness, ranking pagination, radio failures and notification deduplication. See VALIDATION.md for this release's results.

The original detailed artwork has been restored. Actors use sprites; the recovered project contains no rigged 3D character models. See GRAPHICS-RESTORATION.md for the recovery audit and verification limits. Low-power devices can select Mobile graphics. No physical-phone FPS guarantee is made from desktop browser testing.

The ranking index currently uses a shared atomic Blob record; it avoids per-player scans for browsing but should move to an indexed database before very large audiences. Notification batching retains the existing subscription cap. Advertising and real-money payments are not activated; see MONETISATION-PLAN.md.
