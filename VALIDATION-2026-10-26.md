# MARKET RUN validation — 26 October 2026

`npm run build` completed. `npm test` completed with **13 passing test entries, zero failures**, including the multi-scenario gameplay harnesses.

## Automated coverage

- READY → start → four swipe directions → PAUSED → resume → GAME_OVER → restart; repeated starts do not create extra loops. Starting input is isolated from gameplay. Audio failures do not block play.
- Keyboard input, queued controls, lane changes, jump/roll collisions, chase, settlement once, missions, shop, settings and version-one save migration.
- 1,000 general obstacle rows plus 1,200 barrier rows; original barrier supports jump or slide. Crates and vehicles retain distinct collision rules.
- Jetpack lift-off, aerial coins, lateral movement, pause, descent and safe landing. Landing clearance now includes taxis.
- Skill activation, expiry, pause, restart and incompatible effects; duplicate purchases and reward claims.
- Cloud save revisions, explicit conflict resolution, account isolation, CSRF checks, stale responses and invitation recovery.
- Exact fixed-step replay: valid completed run accepted; forged score, invalid input and wrong seed rejected.
- Concurrent username claims, secure session cookies, logout, one-use challenges, zero-score entries, 111-player pagination/search and stable best scores.
- Real ES256/CBOR WebAuthn registration and signed authentication using a software test authenticator. Invalid signatures, wrong origins and missing user verification are rejected by the real verification library.
- Radio catalogue authentication, pagination, secret exclusion, single audio instance, saved preferences, bounded retries and stale request isolation.
- Notification claim deduplication, opt-out, endpoint validation and reward suppression.

## Visual review

Compared extracted frames from the supplied market run.mp4 against the original 3D scene. Reviewed landscape and 390 × 844 portrait layouts, home screen, running, results, restart and pause screens in the browser. No captured browser console errors were reported during the reviewed local run.

Gameplay review used an explicitly local-only authenticated fixture, excluded from the delivery package. Production requires registration; this fixture does not prove real cross-device account setup.

The reviewed home scene fell from about 710 draw calls / 600,000 triangles to about 166 draw calls / 230,000 triangles. These are counters from different moving frames, not measured phone FPS. Geometry is reused; scenery and pickups are pooled; the scene uses the existing animation loop. Adaptive resolution and the Mobile graphics setting remain available.

## Limits

- Physical phone FPS, Face ID/fingerprint prompts, cross-device passkey sync and OS push delivery still need real-device confirmation.
- Artwork is original stylised procedural 3D, not an exact recreation of the reference's character model or production assets.
- Replay validation does not prevent all bots or client-side economy manipulation.
- The shared atomic ranking index needs database indexing and load testing before a very large audience.
- Owner analytics require OWNER_USER_ID or an existing trusted Identity admin role; public usernames do not confer permission.
- HTML alone cannot deploy the secure backend. Use the full Netlify source package.
