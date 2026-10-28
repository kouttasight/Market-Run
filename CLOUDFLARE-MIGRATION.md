# Cloudflare migration — in preparation

This repository preserves the complete existing game, including the latest realistic Okada artwork. GitHub is the source of truth for future updates. The current production service remains on Netlify until the replacement is verified.

**This is not yet a Cloudflare-compatible deployment.** Connecting only the public folder would omit accounts, saves, verified rankings, radio credentials and notifications.

## Required before switching traffic

1. Port the API storage adapter from Netlify Blobs to Cloudflare D1 with conditional writes, preserving account IDs, revisions and record keys.
2. Adapt deterministic run replay to the Cloudflare runtime and measure its CPU usage against the selected plan. Do not accept unverified runs as verified leaderboard entries.
3. Export the existing server records privately, import them into the replacement database and reconcile counts and saved progress. Keep a recoverable backup outside Git.
4. Configure radio, VAPID and owner settings as server secrets. Never commit credentials or player exports.
5. Handle the new domain explicitly: old passkeys are scoped to the Netlify domain. Test recovery-code registration on the replacement domain against migrated records. Browser-only saves and push subscriptions also need an explicit transfer/re-enrolment path.
6. Test sign-in, recovery, import, save conflicts, daily rewards, run validation, rankings, radio and notification delivery on the new host.
7. Connect the private GitHub repository to Cloudflare for future deployments and retain a rollback path. Leave Netlify data intact until migration is accepted.

## Local verification

Use Node.js 22.12 or newer. Run `npm ci`, `npm run build`, then `npm test`. Generated browser bundles and server simulation are rebuilt, not committed. The visual preview fixture is a test tool and must never replace the authenticated production entry point.

## Candidate hosting design

Cloudflare Workers with Static Assets and D1 can serve both the game and its API. Final deployment settings depend on replay runtime compatibility and measured resource usage. A free static hosting plan alone does not guarantee the existing backend fits within free compute limits.
