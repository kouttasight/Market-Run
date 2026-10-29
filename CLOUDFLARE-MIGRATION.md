# Cloudflare migration — deployed

Live game: https://market-run.ajayikk2323.workers.dev/

This repository preserves the complete existing game, including the latest realistic Okada artwork. GitHub is the source of truth for future updates. The original Netlify service and records remain intact for rollback.

The Cloudflare adapter includes accounts, saves, verified rankings, radio and notifications. Production account registration, signed passkey login, saving, daily rewards, valid/forged gameplay replay, duplicate finish, recovery and logout were verified on the new HTTPS host using a disposable test account. Radio and VAPID secrets are installed. The live radio catalogue returns HTTP 200 and 100 playable Nigerian stations on its first page. Redirects are rejected using Workers-compatible manual redirect handling, preserving credential isolation. Physical phone passkey prompts, push delivery and FPS were not tested. Automatic GitHub deployment is pending GitHub's account confirmation.

## Required before switching traffic

Completed: D1 schema and conditional-write adapter; 102 original Netlify records imported and compared field-for-field, including revisions; all nine player records preserved, including six saved games with passkeys. Backups and service settings remain private and excluded from Git. The three other usernames have no saved cloud game and remain reserved. Netlify data has not been removed.

The actual local Cloudflare runtime passes registration, signed passkey login, saves, daily-reward idempotency, exact gameplay replay, duplicate finish, recovery-code rotation, old-code rejection and logout. Software authenticators do not replace a physical-phone check. API requests use a session-specific Durable Object to keep expensive replay work separate between players; D1 conditional writes coordinate shared records. Notification delivery uses a separate object. No paid plan has been enabled.

1. Wire the tested D1 adapter into the Cloudflare API, preserving account IDs, revisions and record keys.
2. Verify the portable deterministic replay in the actual Cloudflare runtime and measure CPU usage against the selected plan. Background verification may be needed for the free plan; do not accept unverified runs as verified leaderboard entries.
3. Export the existing server records privately, import them into the replacement database and reconcile counts and saved progress. Keep a recoverable backup outside Git.
4. Configure radio, VAPID and owner settings as server secrets. Never commit credentials or player exports.
5. Handle the new domain explicitly: old passkeys are scoped to the Netlify domain. Test recovery-code registration on the replacement domain against migrated records. Browser-only saves and push subscriptions also need an explicit transfer/re-enrolment path.
6. Test sign-in, recovery, import, save conflicts, daily rewards, run validation, rankings, radio and notification delivery on the new host.
7. Connect the private GitHub repository to Cloudflare for future deployments and retain a rollback path. Leave Netlify data intact until migration is accepted.

## Local verification

Use Node.js 22.12 or newer. Run `npm ci`, `npm run build`, then `npm test`. Generated browser bundles and server simulation are rebuilt, not committed. The visual preview fixture is a test tool and must never replace the authenticated production entry point.

## Candidate hosting design

Cloudflare Workers with Static Assets, SQLite Durable Objects and D1 serve the game and its API. Free-plan quotas still apply; very long runs and large audiences have not been load-tested.

For local runtime verification, apply `npx wrangler d1 migrations apply market-run --local`, start `npx wrangler dev --ip 127.0.0.1 --port 4182 --var APP_ORIGIN:http://127.0.0.1:4182`, then run `node scripts/test-cloudflare-local.mjs`. It tests only its own disposable account. The `--remote` flag explicitly targets the production origin configured in wrangler.jsonc.

Existing players use **Recover a passkey account** with their username and recovery code to register a replacement passkey on the new domain, preserving their game and rank. They must save the replacement recovery code. Old notification subscriptions remain stored but are skipped until players enable notifications on the new host. Never restore the migration snapshot over newer active-game data.

Future releases run `npm ci`, `npm run build`, `npm test`, then `npx wrangler deploy`, preserving the Worker name, D1 binding, canonical APP_ORIGIN and Worker secrets. GitHub automatic deployment is not connected yet.
