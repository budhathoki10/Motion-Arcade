# Kinecade implementation and verification

## Mobile live camera preview update (2026-12-02)

Active mobile play now keeps the existing local camera stream visible as a compact `YOU · LIVE` picture-in-picture panel below the score bar. The panel uses the same video and tracking-overlay elements as setup, stays inside safe-area insets, and does not start a second camera or inference session. It remains visible during countdown and gameplay even when the optional setup preview is disabled, then clears with the existing camera lifecycle. Landscape phones use a smaller panel. Desktop preview preferences and layout are unchanged.

The ten mobile game flows now assert that the live self-view is visible, at least 104 by 78 CSS pixels in portrait, inside the viewport, and clear of the heading, tracking strip and action toolbar. A separate regression covers the disabled setup-preview preference, and the existing narrow and landscape overlap checks remain active. Browser layout was inspected at 375 by 667 with a synthetic local camera frame; the visual preview is not a physical-webcam test.

Verification after this update: `npm run typecheck` passed; `npm run lint` passed; `npm run format:check` passed; `npm test` passed (14 files, 119 unit tests); `npm run build` succeeded (21 prerendered routes); and `npm run test:e2e` passed all 54 Chromium tests. Real phone camera framing, iOS Safari, Android browser chrome and physical tracking ergonomics remain manual checks.

## Mobile responsive & immersive play update (2026-12-02)

Updated mobile and small-tablet gameplay (`max-width: 800px` and landscape `max-height: 500px`) in `src/pages/Play.tsx` and `src/refinement.css`:

- Active play (`countdown`, `running`, `paused`, `over`) switches to a full-viewport `.game-page-immersive` layout with an undistorted `1.6` (16:10) canvas, safe-area inset padding, overlaid score/mute/fullscreen HUD, and bottom action controls (`Pause game`, `End run`, and `Skip object` for ObjectHunt).
- Fixed `air-sketch` landscape canvas clearance and `.sketch-tools` placement so the drawing toolbar never overlaps the heading, canvas, status bar, or action buttons; overlaid `gesture-battle` confidence progress without disturbing the centered canvas grid; hid empty `.game-message` pills; scaled countdown typography on narrow screens; and used `justify-content: safe center` on full-screen pause/result overlays so short landscape screens do not clip scrolled content.
- Split the mobile immersive E2E suite in `e2e/arcade.spec.ts` per game and added layout/overlap checks across `320x568`, `375x667`, `414x896`, `667x375`, and `768x500` viewports, plus `320x568` zero-overflow checks across all ten public routes.

Verification after this update: `npm run typecheck` passed; `npm run lint` passed; `npm run format:check` passed; `npm test` passed (14 files, 119 unit tests); `npm run build` succeeded (21 prerendered routes); and `npm run test:e2e` passed all 53 Chromium E2E tests (with deterministic synthetic camera tracking for gameplay tests and pinned MediaPipe fixture inference). Physical mobile hardware, Safari/Firefox, and real webcam ergonomics remain manual checks.

## Forgiving timed-session update (2026-12-02)

All ten games now receive one persisted, user-selected session duration from 15 to 600 seconds. The play HUD shows remaining time. Negative gameplay events deduct points without ending the session, and scores never fall below zero: missed fruit and bombs in AirSlice, escaped enemies in FingerShot, expired targets in AirBox, cliff or boundary contacts in FaceFly, collisions in HeadRunner, pose timeouts in PoseRush, lost GestureBattle rounds, ObjectHunt timeouts and missed BlinkBattle cues. FaceFly uses a continuous control signal: an open mouth (or held nod control) makes the eagle rise and a closed mouth makes it descend. PoseRush cycles its pose set, BlinkBattle continues reaction cues, and GestureBattle starts another match until the shared timer ends. AirSketch has no enemy or failure collision; its challenge result remains the measured drawing-match score.

Verification after this update: strict TypeScript passed; ESLint passed; Prettier check passed; 119 unit tests across 14 files passed; 38 Chromium development E2E tests passed; eight production E2E tests passed; the 21-route SEO gate passed; and the production build succeeded. The automated suite covers selected-duration persistence, the common timeout for all ten games, non-fatal score penalties, continuous FaceFly mouth state, tracking readiness, lifecycle cleanup, real pinned model initialization, worker execution and responsive accessibility scans. Camera gameplay tests use deterministic synthetic tracking and fixtures. Physical webcam feel and recognition accuracy still require manual verification.

## SEO/AEO/GEO verification update (2026-12-02)

Implemented a shared, explicit indexing policy, stable schema graphs, reviewed-date sitemap, separate search/training crawler rules, visible breadcrumbs and game guides, accurate requirements/privacy content, per-game social images, responsive WebP, hydration with deferred local progress restoration, ownership-token configuration and optional local Web Vitals events. See the five `SEO-*.md` reports for the current findings and release actions. No deployment or remote publish occurred.

Final verification passed 111 unit tests and all 37 development browser tests. The FaceFly fixture activates the real Pause button immediately after the running controls appear; its score-freeze, resume and persistence checks remain intact. Camera/model tests run serially to avoid GPU contention. Both indexable-fixture and safe noindex builds passed all eight production tests. No tests were disabled. Production checks cover both indexing states, no-JavaScript HTML, HTTP redirects/404s, hydration, saved settings, model/worker execution under CSP and desktop/mobile axe scans. Final lab Lighthouse measured desktop 100/100/100/100 and mobile 95/100/100/100 (performance/accessibility/best practices/SEO), with CLS 0 for both. These are local, single-navigation results against a reserved-origin fixture; mobile LCP was 2.94 s and no real-user p75 or INP pass is established. Physical webcam accuracy, live search indexing, WAF behavior and manual accessibility checks remain unverified. The final local build is kept safely noindex until the owner supplies a production origin and enables indexing.

## Kinecade rebrand (2026-12-02)

Renamed the interface, accessible logo labels, route metadata, FAQs, score sharing, drawing exports, package, generated app icons, social preview and documentation to Kinecade. The logo now uses a K mark. Existing progress and preferences keep the original `motionarcade.v1` storage key, covered by a regression test. Capture tools accept `KINECADE_URL` and `KINECADE_GAMES` while retaining the previous environment variables as aliases. No GitHub repository rename or deployment was performed.

Desktop and mobile homepage screenshots were inspected at 1280 px and 390 px; 42 route/viewport captures found no horizontal overflow. Screenshots are saved locally under `artifacts/kinecade-home-*.png` and `artifacts/routes`. The homepage copy now correctly describes desktop camera-only gameplay.

Rebrand validation: TypeScript, lint, formatting, 88 unit tests, both production browser tests and the production build passed. The latest full development-browser suite passed 36 of 37 tests. FaceFly's synthetic lifecycle test timed out when the flight ended before the Pause action completed; the branding assertions and all other browser tests passed. This is an outstanding automated test limitation, not physical webcam verification. No failing test was disabled.

## Tracking verification update

Each desktop game now shows a live detection check for its required hand/index finger, face, upper-body joints, hand gesture input, or a supported household object. Calibration and Start require 350 ms of stable tracking. Missing tracking clears verification; samples older than 750 ms disable Start. The click handler rechecks current input and countdown loss pauses before gameplay starts. Stale status labels also clear automatically.

Verification: 87 unit tests and 37 Chromium browser tests passed, including five readiness flows that exercise missing input, detection, loss after calibration, recovery, and stalled inference. Desktop verification screenshots are under `artifacts/readiness-*.png`. The production build passed. These automated checks use synthetic input; physical webcam verification remains a manual check.

> Current desktop revision: see [PIXI_MIGRATION.md](PIXI_MIGRATION.md). Five games now use PixiJS 8.23.0 and all ten require camera input. The alternative-control and Canvas-only descriptions below document the earlier release and are superseded by this revision. Mobile gameplay work is deferred. Earlier size and FPS measurements must not be treated as current PixiJS results.

Verified locally on 2026-12-01. Code and automated verification are complete. No deployment, remote push, account setup, or paid service was performed. Physical webcam and hardware/browser compatibility checks remain a manual release gate.

## Current audit

The purple interface was replaced with a restrained charcoal/lime identity. All ten games now use on-demand WebP scene plates or sprite atlases, shared 2.5D helpers, layered procedural audio, functional quality presets, and actual gameplay captures in the library. Tracking hysteresis, time-based smoothing, median calibration, camera dimensions, wrist timing, loss/reacquisition, reaction timing and resource cleanup were audited and preserved. SEO/AEO includes visible static HTML and route-specific metadata. The full current findings and limitations are recorded in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).

## Actual checks

| Command                       | Observed result                                                                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm install`                 | Completed after resolving an npm 10 peer-resolution crash by pinning installed compatible versions; the subsequent normal install succeeded  |
| `npm run models:download`     | Five official models downloaded; exact byte lengths and SHA-256 hashes verified against the committed manifest; matching 0.10.32 WASM copied |
| `npm run typecheck`           | Passed in strict mode                                                                                                                        |
| `npm run lint`                | Passed                                                                                                                                       |
| `npm test`                    | 87 tests passed across 13 files                                                                                                              |
| `npm run test:e2e`            | 37 Chromium tests passed                                                                                                                     |
| `npm run build`               | Passed; generated static `dist`                                                                                                              |
| `npm run test:e2e:production` | 2 production browser tests passed, including actual worker inference under the prepared CSP                                                  |
| `npm run capture:gameplay`    | Ten running game canvases and ten full mobile pages captured; honest WebP thumbnails regenerated                                             |
| `npm run measure:performance` | Three flagship fallback runs sampled 175 frames each at the 60 Hz cap in local headless Chromium                                             |
| `npm run format:check`        | Passed                                                                                                                                       |
| `npm audit --omit=dev`        | 0 reported vulnerabilities at verification time                                                                                              |

The final checks were rerun after fixing phone pause-overlay overflow, camera cleanup test timing, gesture rearming, pose demonstration elbow controls, lifetime high-score retention, and pausing before missing/stale tracking can advance gameplay. Earlier failed runs are not counted as passes.

## Game-by-game status

Every game has a real implementation, original local artwork, difficulty selection, three-second countdown, pause/resume, restart, finish/exit, score persistence, sound controls, tracking status, graphics presets, and shared cleanup. Browser tests open all ten routes; unit tests exercise each game's actual logic. The production smoke test drives a real face-model camera pipeline using a synthetic image stream.

| Game          | Implemented gameplay and controls                                                                                                                                       | Automated evidence                                                                                                     | Physical webcam |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------- |
| AirSlice      | Photoreal fruit/bomb atlas, kitchen plate, rotating launches, aligned halves, blade glow, juice/debris; real index tracking and swept collision; pointer/touch fallback | Swept collision and single-award unit tests; browser dragging and finish flow                                          | Not performed   |
| FaceFly       | Realistic animated eagle and cliff sprites, mountain-valley plate, atmosphere/banking; real jaw-open edges, nod option, gravity and gates                               | Synthetic blendshape edges; flight physics; permission and load-failure recovery                                       | Not performed   |
| FingerShot    | Metallic ships, asteroid/shield/explosion sprites, nebula/parallax, twin lasers, banking, enemy types and boss; real normalized pinch/hysteresis                        | Cooldown/collision cleanup unit tests; browser play, pause, restart, finish and saved results                          | Not performed   |
| AirBox        | Photoreal gym, gloves and training pads, impact particles/shake; real visible wrists, body-normalized reach velocity, timed targets and seated range                    | Single-award target and timer logic                                                                                    | Not performed   |
| PoseRush      | Twelve realistic adult athlete reference sprites in a motion-capture studio; angle/hold scoring remains separate from rendering; seated mode                            | Synthetic angle logic, hold scoring and all 12 demonstration targets                                                   | Not performed   |
| AirSketch     | Cinematic light studio, smoothed glowing strokes, solid/neon/fire/ink/rainbow brushes, eraser, undo/redo/clear and PNG export                                           | Stroke and geometry unit tests; real PNG browser download and editing controls                                         | Not performed   |
| GestureBattle | Realistic hand sprites and arena, animated opponent reveal; stable recognition, independent preselected opponent, best of 3/5/endless, history and streaks              | Outcome/scoring and duplicate prevention; relaxed-hand/cooldown regression; browser rounds                             | Not performed   |
| HeadRunner    | Photoreal vehicles and sunset plate, pseudo-3D projected curved road, depth scaling/fog, steering, traffic, coins, shields and near-miss play                           | Lane/coin logic; mobile controls; real model camera stream, loss/recovery and exit cleanup; production worker/CSP flow | Not performed   |
| ObjectHunt    | Actual mirrored webcam feed is the playfield, with translucent scan HUD and realistic supported-object references; camera required                                      | Stable-confidence synthetic detections, skip logic, actual model initialization, embedded label verification           | Not performed   |
| BlinkBattle   | Restrained biometric scanner, cue pulse and reaction visualisation; real calibrated/debounced blink rounds and persistent best                                          | Synthetic blink cooldown and actual reaction-time game logic                                                           | Not performed   |

Pose demonstration input is explicitly labelled and excluded from gameplay achievements and challenges. ObjectHunt has no fake fallback. AirSketch's template comparison is geometric and is not arbitrary-drawing AI recognition.

## Shared systems and product features

| Feature            | Status and actual behavior                                                                                                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home / library     | Complete; original tracking illustration and game artwork, editorial/local-history picks, search and category filters, privacy and browser guidance; no home camera request                                      |
| Required routes    | Complete: home, games, ten play routes, personal leaderboard, challenges, achievements, profile, settings, instructions, about, privacy and not-found                                                            |
| Camera manager     | Explicit video-only permission, device selection, cancellation, error messages/retry, disconnect handling, track shutdown on finish/exit, hidden-tab inference suspension                                        |
| Vision manager     | One model at a time, lazy initialization, pinned same-origin assets, GPU-to-CPU fallback, worker-to-main-thread fallback, adaptive frequency, unique video-frame processing                                      |
| Tracking           | Mirroring, EMA smoothing, normalized pinch, confidence thresholds, stable gesture holds, debouncing, neutral calibration, head dead zone and rearm, safe pause on lost/stale input                               |
| Shared game engine | requestAnimationFrame, frame-rate-independent movement, clamped delta time, 960×600 world mapping, texture cache/disposal, perspective/parallax helpers, bounded particles, layered procedural sound and cleanup |
| Profile            | Validated local display name/avatar, games and playtime totals, personal bests, achievement/challenge links                                                                                                      |
| Leaderboard        | Explicitly personal and device-local; per-game/per-difficulty lifetime bests, game filters, dates and up to 500 recent results; demonstrations excluded                                                          |
| Challenges         | Deterministic local-calendar quests, real finished-run metrics, completion/history, streak calculation, date refresh while open                                                                                  |
| Achievements       | 25 actual-event milestones with progress, persistence and visible notifications; no fabricated player data                                                                                                       |
| Preferences        | Volume/mute, camera selection and preview, tracking overlay, hand/gesture/head sensitivity, reduced motion, functional Auto/Low/Medium/High quality, contrast, input and FPS                                     |
| Local data         | Versioned validation, corrupt/unavailable storage recovery, confirmed app-only deletion, reset preferences; no cloud synchronization                                                                             |
| Sharing            | Browser Web Share with clipboard fallback; score text only. Drawing PNG contains artwork only                                                                                                                    |
| Responsive UI      | Home screenshots checked at 375, 390, 430, 768, 1280 and 1440 px; mobile navigation and paused game checked; overflow regression fixed                                                                           |
| Accessibility      | Semantic navigation/forms, visible focus, skip link, labelled controls, native confirmation dialog, reduced motion, touch alternatives. Visual canvas and physical-control limitations are documented            |
| Privacy/security   | No recordings, frame uploads, facial identification, microphone or analytics. Same-origin models/fonts. Prepared CSP, Permissions Policy, nosniff, referrer and frame headers                                    |
| SEO/branding       | 21 prerendered routes, per-route metadata and schema, visible FAQs, generated social PNG/icons/manifest, guarded sitemap/robots and canonical configuration. Real production origin still needs configuration    |
| Build/CI           | Lockfile, exact versions, ignore rules, prerendered static build, clean-route/header configuration and GitHub Actions quality checks. No publishing workflow                                                     |
| Documentation      | README, this inventory, AGENTS and third-party source/license notes complete                                                                                                                                     |

## Model verification boundaries

- All five downloaded model URLs returned usable binaries and their hashes are pinned in `scripts/model-manifest.json`.
- The five actual MediaPipe model classes initialized and ran inference in Chromium. The official portrait fixture produced more than 400 face landmarks.
- Gesture and household-object labels were inspected from the downloaded model metadata.
- The actual camera/session/adapter path calibrated from a synthetic canvas stream, rejected resume during missing tracking, recovered, paused on loss, and stopped tracks on navigation.
- The production build performed **worker inference**, verified through its status, with the prepared Content Security Policy and no reported CSP violations or page exceptions in the smoke flow.
- These checks do not establish physical camera accuracy, hand/pose/object recognition quality across people and environments, or mobile hardware compatibility.

## Measured build output

The final gameplay capture pass launched all ten games and saved real running-game canvases plus full mobile pages. The platform was also inspected through the shared browser at desktop and mobile sizes. `artifacts/gameplay/desktop-contact-sheet.png` provides the ten-game comparison; individual PNGs remain under `artifacts/gameplay`.

The last Vite build produced 290.62 kB of initial JavaScript (94.10 kB gzip), plus lazy route/game chunks. Vision loads separately at 131.13 kB (40.48 kB gzip); its worker bundle is 126.78 kB. Game art totals 4,451,891 bytes, including 251,512 bytes of thumbnails. Five model assets in `dist/models` total 39,567,200 bytes. Complete static output is 67,793,375 bytes (about 64.65 MiB), including matching WASM, models, fonts, prerendered pages and artwork. The homepage does not download models or per-game atlases.

Per-game art: AirBox 828,694 B; AirSketch 3,578 B; AirSlice 674,704 B; BlinkBattle 7,286 B; FaceFly 610,306 B; FingerShot 621,254 B; GestureBattle 323,382 B; HeadRunner 400,858 B; ObjectHunt 246,690 B; PoseRush 482,670 B. The local headless-Chromium Auto-quality sample recorded 60.0 FPS, 16.67 ms average and at most 16.8 ms p95 for AirSlice, FingerShot and HeadRunner over 175 retained frames each, with zero frames over 20 ms. This is a controlled fallback-input measurement, not physical webcam, phone, battery or cross-browser performance evidence.

## Remaining manual release work

1. Run the README's physical webcam checklist for all games, multiple lighting conditions, glasses, camera selection/disconnection, seated controls, normal blinking, head-neutral rearm and pinch calibration.
2. Validate on real phones/tablets and Safari/Firefox. Current automated browser coverage is Chromium on the local Windows environment. The Linux CI workflow is supplied but has not been executed on a remote runner here.
3. Confirm camera performance, comfort and accuracy with actual players. Main-thread fallback may reduce responsiveness on slower devices.
4. Set VITE_SITE_URL to the real HTTPS production origin and rebuild. Canonicals/sitemap remain safely noindex until configured; PNG social assets are already generated.
5. Deploy yourself when ready. No credentials or paid infrastructure are required for the supplied static setup.

The implementation has no backend, accounts, multiplayer, global competitive leaderboard, cloud backup, music tracks, custom-trained models, or arbitrary-drawing recognition. These are not presented as working features.

## Fast-motion tracking across games (2026-12-03)

- Requested a preferred 60 FPS camera stream without making it mandatory. All ten game sessions can sample fresh frames at a 16 ms minimum interval when inference is fast; expensive inference still backs off and never overlaps or queues old frames.
- Applied motion-adaptive smoothing to hand/gesture cursors, head movement and both pose wrists. Small movement remains filtered, while fast movement and direction reversals catch up sooner. Object detection benefits from the shared sampling scheduler without invented landmark controls.
- Brief missing tracking freezes game updates for up to 200 ms from the last tracked sample and recovers automatically. Sustained loss or stale inference still pauses; missing input clears action and stroke history. Air Box now checks swept wrist paths so a quick reach cannot skip an intervening target, and resets those paths on loss.
- Passed 139 unit tests, typecheck, lint, formatting, production build and SEO checks. Browser suite: 53/55 passed initially; the two failures (restart calibration and mobile Air Box countdown tracking freshness) both passed on an unchanged-source rerun. The initial run overlapped formatting/HMR activity; no retries were hidden. The new brief-loss recovery test passed.
- Remaining manual verification: compare sudden hand/body movement on physical webcams and slower devices. Synthetic tracking and official model fixtures are not physical-webcam verification. These changes reduce application delay and recovery interruptions; they do not guarantee model detection in blurred or occluded frames. No model assets, confidence thresholds or dependencies changed.

## Discord visitor notifications (2026-12-03)

- Added pinned @kushal_b/devnotify 1.0.0 in a server-only Vercel endpoint. Browser sends a same-origin POST on production page loads; webcam processing is unchanged.
- Requires server environment variables documented in .env.example and README. Redis atomically suppresses repeat IPs across instances using HMAC keys. Discord receives the raw IP; privacy copy discloses this.
- Passed typecheck, lint, 119 unit tests, 3 notification tests (real SDK with mocked network), and production build. Desktop/mobile screenshots reviewed. No physical webcam claim.
- Deployment, real Redis persistence, trusted Vercel IP headers, live Discord delivery, firewall limits and secret configuration still require production verification. Delivery is best effort; a process crash after claiming an IP can suppress that alert, and network retries can duplicate messages.
- Full browser suite: 54/54 passed (5.4 minutes), including synthetic-camera gameplay, mobile layouts and fixture-based MediaPipe inference. These are not physical-webcam tests.

## Google Search favicon compatibility (2026-12-03)

- Live homepage inspection found an SVG primary favicon, an accessible Apple PNG icon, and a 404 at /favicon.ico. Robots permitted crawling. This is a compatibility/discovery improvement, not proof of the reason Google selected its default globe.
- Generated a 96x96 PNG search favicon and a conventional ICO containing a 48x48 PNG from the existing original mark. The HTML declares stable /favicon.png and /favicon.ico URLs. The SEO gate checks raster declarations on all 21 generated routes, PNG dimensions, ICO header and embedded image dimensions.
- Passed typecheck, lint, 139 unit tests, production build and SEO gate. Generated favicon inspected visually. This fix is local and has not been published. After deployment, verify both URLs return image responses and request homepage indexing through Search Console. Google controls recrawl timing and favicon display.
- Browser regression suite: 55/55 passed in one run (5.7 minutes). Desktop/mobile screenshots reviewed; this is not physical-webcam verification.

## Visitor notification PR verification (2026-12-03)

- Corrected IP extraction to Vercel's documented, platform-overwritten x-forwarded-for header. Added notification tests to CI and included the server API in formatting commands. No credentials are included in .env.example.
- Live Redis and Discord delivery still require configured Vercel environment variables and a fresh-IP visit. The README explains preview-origin configuration and why a 204 response alone does not prove delivery.

## CI tracking-test correction (2026-12-03)

- Investigated failed GitHub push run 47140380237: 53 browser tests passed; brief-loss timing and real-model startup failed, including their retries. The separate PR run was still executing. Identical verify names from duplicate push/PR workflows obscured the older failure in summary reads.
- Brief-loss E2E coverage now installs Playwright's clock before app initialization, pauses it after startup, and advances exact 100/300 ms intervals. Slow CI rendering cannot stretch the intended short loss into sustained loss.
- The real MediaPipe fixture test now accepts the app's legitimate cold-model countdown safety pause, observes recovery into running, and waits for actual tracked/untracked status instead of fixed sleeps. Camera cleanup and refusal to resume without tracking remain asserted. No production safety thresholds were weakened.
- CI runs on pull requests and pushes to main; superseded runs on the same ref are cancelled. This removes redundant feature-push runs without skipping PR or production-branch verification.
- Downloaded CI snapshots confirmed the real-model test was still displaying countdown 2/1 when its old 8-second assertion expired. The revised test allows up to 45 seconds for that transition on software-rendered runners; this does not extend gameplay tracking freshness. Downloaded browser-report bundles under artifacts are excluded from source linting.
- Local correction validation passed: both formerly failing E2E cases repeated twice (4/4), plus the earlier clock test 3/3 and model lifecycle 2/2. Typecheck, lint, formatting, 139 unit tests and 3 notification integration tests passed. Remote full-pipeline verification remains required before merge.
