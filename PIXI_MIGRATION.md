# Desktop PixiJS and camera-only revision

This revision supersedes the earlier Canvas-only implementation and alternative-control descriptions.

## Rendering

PixiJS 8.23.0 is pinned in package.json and package-lock.json. AirSlice, FaceFly, FingerShot, AirBox and HeadRunner use `PixiFrameRenderer`: a real Pixi Application, GPU atlas subtextures, pooled Sprites/Text, Graphics, additive particles and a cached vignette texture. WebGL is preferred; Pixi's Canvas backend is a compatibility fallback. PoseRush, AirSketch, GestureBattle, ObjectHunt and BlinkBattle retain Canvas 2D.

The existing GameLoop owns requestAnimationFrame. Pixi's ticker is stopped. Physics, scoring and vision inference retain their own timing. Quality settings change renderer resolution. Destruction stops rendering, destroys scene nodes, releases subtextures and unloads owned artwork. Restart replaces the canvas so a destroyed WebGL context cannot be reused. Initialization errors are surfaced in the game UI.

Pixi is dynamically imported only when starting a supported game. The homepage does not load it. The added renderer bundle has a download cost; installed versions and production chunk sizes are recorded in the build output.

## Desktop camera controls

All ten games require an explicit camera action, local model loading and calibration. Mouse, keyboard and touch cannot steer, slice, shoot, draw, select a battle gesture or drive a pose demonstration. Menus, settings, drawing tools, pause, stop and export remain ordinary clickable controls. Escape pauses. Existing stored input preferences cannot enable the old gameplay path. Player progress is retained.

Mobile gameplay work is deferred. Existing responsive site navigation remains available, but this revision targets desktop Chrome and Edge.

## Verification boundaries

TypeScript strict mode, lint, formatting and all 82 unit tests passed. The camera-only browser suite passed 32 tests, including real model initialization and tracking loss/recovery. The production suite passed two tests after adding Pixi's CSP-safe uniform adapters (`pixi.js/unsafe-eval`); no JavaScript `unsafe-eval` permission was added. The static build generated 21 routes. The production dependency audit reported zero vulnerabilities.

The final initial JavaScript entry is 290.42 kB (94.03 kB gzip). The lazy Pixi renderer chunk is 360.03 kB (110.23 kB gzip), with additional backend chunks loaded as required. Game artwork totals 4,441,037 bytes. Complete static output is 68,416,568 bytes (about 65.25 MiB). All ten desktop gameplay captures were refreshed under `artifacts/gameplay/desktop`; mobile gameplay was not part of this revision.

The final controlled synthetic-camera run measured AirSlice at 32.0 FPS (105 frames), FingerShot at 35.0 FPS (175 frames) and HeadRunner at 26.4 FPS (175 frames). Paint intervals are sampled from the actual GameLoop, not merely the browser refresh callback. Sampling stops when a run finishes; AirSlice therefore has a shorter sample. The local headless run misses the 60 FPS target, and HeadRunner also misses the 30 FPS target. These short samples must not be presented as sustained or physical-webcam performance or as proof of improvement over Canvas. Hardware WebGL performance with a physical webcam remains unmeasured. Raw results are in `artifacts/performance.json`.

`e2e/synthetic-camera.mjs` intercepts the vision session only inside browser automation. It supplies deterministic simulated input to the real gameplay and renderer. It is not imported by the application or included in production. The separate vision and production tests initialize real MediaPipe models and use an official portrait fixture. Neither form of automation proves physical webcam accuracy for all ten games.

Physical hand, face, pose, gesture and object gameplay on a webcam remains a manual release check. Earlier fallback-input FPS measurements do not establish performance for this revision. Use `npm run measure:performance` for the current controlled synthetic-camera measurement.

## Run and deploy

Run `npm ci`, `npm run models:download`, then `npm run dev`. Enable the camera on localhost, calibrate, and start a game. For static hosting, set `VITE_SITE_URL` to the final HTTPS origin and run `npm run build`. Vercel configuration and CI remain prepared. No deployment was performed.
