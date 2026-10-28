# MARKET RUN — graphics restoration

## Status

Implemented and built locally. This restoration has NOT been deployed to production. The preceding procedural 3D release finished deploying while the new restoration brief arrived; the restoration does not modify that deployment.

## Root cause and recovery

The regression was introduced by client/scene3d.js and its default script inclusion. That experimental renderer replaced the detailed character and scene artwork with primitive procedural geometry, then hid the original world renderer. The original assets were neither missing nor corrupt.

The project has no Git repository/history. Recovery used work/before-market-3d.html, work/pro-upgrade-original.html, earlier delivery ZIPs and the original embedded assets. A complete source-package backup plus game.html, scene3d.js and build.mjs were saved in work/graphics-backup-2026-10-26 before restoration edits.

All 15 original assets match the pre-3D backup by SHA-256: street, market decorations, Teni running/actions, jump, stumble, fall, facades, danfo bus, props, original slide, officer, dog, male gait and the improved slide sequence. See assets/recovered-originals.json for hashes.

## Implemented restoration

- Removed the experimental scene from the default build and restored the detailed perspective renderer, original character identities, officer, dog, vehicles and animations.
- Restored original board-break, jetpack, coin and particle drawing that the replacement scene bypassed.
- Reused the original asphalt photograph on fixed world segments, so the surface travels through the scene instead of expanding from a static background.
- Added restrained warm atmospheric grading, supported anisotropic texture filtering and antialiasing on higher graphics settings.
- Corrected the left-side GPU facade texture orientation and replaced the old branded roadside sign with the recovered produce stall.
- Added roadside poles and sagging wires to the existing geometry batch, without adding obstacles or changing collisions.
- Added a soft character contact shadow and kept adaptive quality, three world-material batches and the existing single animation loop.
- Added an original detailed taxi cutout, compressed to an 82,932-byte transparent WebP. The taxi collision and obstacle rules are unchanged.
- Kept MARKET RUN, its slogan and the existing menu structure; adjusted the home action position so it covers less of the runner.

## Data and functional protection

No player records, balances, scores, unlocks or storage keys were reset or migrated by this restoration. No backend, account, leaderboard, radio or reward code was changed. A regression contract compares 17 gameplay/save/control function bodies against the pre-restoration backup. All remain identical.

The build completed and the full automated suite passed with 14 test entries and zero failures after the initial restoration. Both final graphics/gameplay test entries also passed after the shadow and scenery polish. Coverage includes start/pause/restart, swipes, jumps/slides, collisions, fair rows, power-ups, old saves, purchases/rewards, auth, replay, radio and notification logic.

## Visual evidence and limits

outputs/restored-renderer-running.png and outputs/restored-renderer-slide.png are 390 × 844 captures of the actual Canvas fallback renderer, produced with a controlled local fixture. They are NOT browser screenshots or measurements of a real phone. outputs/movement-live-preview.png is a historical browser screenshot of the detailed pre-regression style.

Browser automation repeatedly timed out during this restoration. A fresh browser inspection of the restored main menu and WebGL shader, physical-phone FPS, device passkey prompts and push delivery remain unverified. Production publication is therefore on hold.

No rigged GLB, glTF, FBX, OBJ or Blender character models, PBR material sets or HDR lighting files were recovered. The earlier premium appearance used detailed raster artwork on a perspective-rendered world, with sprite-based actors. This restores that appearance; it is not a completed fully rigged, physically based 3D recreation. Building that requires suitable model/animation/material assets and further implementation, not relabelling the recovered sprites as 3D models.

## Taxi asset provenance

Generated with the built-in image-generation tool. Original: assets/lagos-taxi-source.png. Optimised game asset: assets/lagos-taxi.webp. The exact prompt is in assets/lagos-taxi-prompt.txt. Original recovered artwork was not repainted.

## Preview and delivery

Local visual-only preview: http://127.0.0.1:4180/?restored=1 (requires the running local preview server). It uses a clearly labelled local fixture to inspect gameplay, not a public guest login.

The full ZIP contains editable source and Netlify functions. The HTML export still requires the existing same-origin backend for compulsory accounts and live services. Do not use a static-only upload to replace the full deployed backend.
