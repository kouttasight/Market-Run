# Okada Express update

- Jetpack is replaced by Okada Express: an eight-second grounded motorcycle ride, available as a pickup after 400 metres. Steer left/right through a ground coin trail; jump and slide resume after expiry. Traffic is cleared for the protected bonus ride. Speed accelerates smoothly, timers freeze when paused, and dismount grants two seconds of protection.
- Original characters and outfits remain, with an original rear-view motorcycle, seated legs, hands on grips, wheel tread motion, lane lean and reduced-motion support.
- Ojuelegba Bus Park appears at 480 metres, alternating with Market Mile every 480 metres.
- Roadside danfo parking, shade shelters and signs use original art; three playable lanes remain clear.
- Every three consecutive obstacle jumps, barrier slides or close dodges award bonus coins: 15, 20, 25, then 30 maximum per reward. A collision resets the chain. Flight cannot earn these bonuses.
- Bonus coins are included in run earnings and saved with the existing wallet. The results screen shows the included streak total.
- Existing account, radio, progression and save formats are retained. No new email registration.
- Scenery uses bounded distance ranges and existing textures; Canvas scenery list is reused. Existing adaptive resolution, pools and fixed simulation timing remain active.

Validation: existing 14 test entries pass; dedicated district/streak tests pass for collision integration, pause, flight exclusion, reset, reward cap, single settlement and compatible saved earnings. Offline portrait Canvas render inspected. All 14 test entries passed for this update, including motorcycle controls, ground coin collection, pause, safe expiry, restart and all four characters. Final cosmetic adjustment passed the focused Okada test. Real iPhone/WebGL interaction and phone FPS remain unverified.

Deployment: full source ZIP includes Netlify backend. HTML needs the same-origin deployed API for accounts, cloud saves and radio. It is not a standalone offline version of those services.
