# Independent driving vehicles — 27 October 2026

Buses drive toward the player at 7 m/s, taxis at 9 m/s and keke at 6 m/s. These are independent world speeds, replacing motion derived from the runner speed. The same world positions drive drawing and collisions. Tyre tread moves according to actual vehicle travel; subtle suspension remains. Reduced motion suppresses the decorative tyre/suspension effects, while necessary gameplay travel continues.

New obstacle groups wait until the previous group has passed the player, preventing faster traffic from combining with slower obstacles into an unavoidable three-lane blockage. Existing two-lane limits and reaction distances remain. Pausing freezes vehicles and tyre motion; pooled objects and new runs reset travel.

Build passed. All three focused suites passed: gameplay (including five detailed harnesses), graphics compatibility and exact server replay. Added tests cover movement with the camera held fixed, independent speeds, tyre travel, pause, pooled reuse, approaching collisions and left/right dodges. The local HTTP preview was verified to serve the new driving and wheel code.

The MP4 is an offline recording of the actual Canvas fallback renderer, not a browser or phone performance test. Browser automation timed out; physical-phone verification remains outstanding. Production was not published. Previous slide/barrier changes and existing saves, accounts and radio remain in the project.

The complete ZIP includes editable source and Netlify functions. The HTML ZIP is the frontend only; online accounts and radio still require the existing same-origin backend.
