# Kinecade

> Current desktop revision: see [PIXI_MIGRATION.md](PIXI_MIGRATION.md). Five games now use PixiJS 8.23.0 and all ten require camera input. The alternative-control and Canvas-only descriptions below document the earlier release and are superseded by this revision. Mobile gameplay work is deferred. Earlier size and FPS measurements must not be treated as current PixiJS results.

**Your body is the controller.** Ten original browser games with local hand, face, pose, gesture, and object detection. No account, server, paid AI API, or video upload.

## Run locally

Requires Node 22.19+ and npm. From this directory:

```sh
npm ci
npm run models:download
npm run dev
```

Open http://127.0.0.1:5173. Models and matching WASM are already downloaded in this workspace. On a fresh checkout the download script is required. It fetches approximately 40 MB of official models and copies the WASM files from the pinned package. Downloads are cached in `public/models`; the generated manifest records byte counts, source URLs, and SHA-256 checksums. These large generated assets are ignored by Git and copied into `dist` during a build.

The home page never asks for camera permission. All games use desktop camera controls. Click Enable camera, wait for model loading and the detection tick, calibrate, then start. Mobile gameplay is not yet verified.

## Games and controls

| Game          | Camera control                                         | Alternative / mechanics                                                                                 |
| ------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| AirSlice      | Index fingertip blade                                  | Timed swept slicing, fruit, bombs, combos and gravity                                                   |
| FaceFly       | Continuous mouth-open lift, optional held head nod     | Timed lift/descent flight, gates, score penalties and increasing speed                                  |
| FingerShot    | Index position and normalized thumb-index pinch        | Timed enemy hunt, cooldown, shields and boss every 18 spawns                                            |
| AirBox        | Visible wrists and normalized wrist velocity           | User-timed target session, gentle reaches, streaks and seated mode                                      |
| PoseRush      | Upper-body joint angles and one-second hold            | Explicit pose demonstration with shoulder and elbow sliders; 12 targets, seated reduced reach           |
| AirSketch     | Pinch to draw with index fingertip                     | Mouse/touch; colors, width, eraser, rainbow/neon, undo/redo/clear, PNG export, timed geometric matching |
| GestureBattle | Closed_Fist, Open_Palm, Victory                        | Rock/Paper/Scissors buttons; best of 3/5 or timed endless, stable gesture hold, release gating, history |
| HeadRunner    | Calibrated horizontal head movement with neutral rearm | Arrow keys or lane buttons; three lanes, reachable safe lanes, coins, shields, distance                 |
| ObjectHunt    | EfficientDet Lite0 object detection                    | Camera only; bottle, cup, book, chair, cell phone; confidence and hold threshold, skip/history          |
| BlinkBattle   | Debounced natural blink blendshapes                    | Space/tap/React button; ten short cues, reaction scores, best response time, rest reminder              |

PoseRush demonstration results never unlock gameplay achievements or challenges. Geometric drawing scoring compares strokes with a shown template; it does not recognize arbitrary drawings.

## Product features

- Searchable game library and functional routes for instructions, about, privacy, settings, local profile, personal leaderboard, achievements, and daily challenges.
- Per-game and per-difficulty personal bests, up to 500 recent runs, lifetime aggregate metrics, 25 achievements, daily challenge history and local streaks.
- Deterministic challenges use the local date and refresh while open. Progress updates when a real run finishes. End run saves the actual current result.
- Sound, volume, camera selection/preview, tracking overlay, sensitivity, graphics quality, contrast, input preference, and reduced motion have functional effects. No unused music toggle.
- Auto, Low, Medium, and High graphics modes change canvas resolution, particles, shadows, glow, and atmospheric effects. Auto samples frame timing and can reduce or restore quality without changing vision thresholds.
- Text-only score sharing, local artwork export, confirmed deletion, corrupt-storage recovery, visible errors and retry actions.
- Per-game WebP scene plates and sprite atlases load on demand and are released after leaving a game. Library artwork is captured from the running game rather than separate promotional art.

## Architecture

React 19, React Router, TypeScript strict mode, Vite, Tailwind 4, CSS transitions, Lucide, Zustand, and MediaPipe Tasks Vision 0.10.32. Fonts are bundled with Fontsource.

```text
src/
  App.tsx                  routes, navigation, lazy loading, error boundary
  pages/                   home, library, game shell, product pages
  components/              gameplay artwork, cards, dialog, notifications
  games/                   ten lazy-loaded game implementations
  engine/                  loop, performance presets, texture cache, 2.5D rendering, physics and audio
  vision/                  camera, model manager, worker, tracking, calibration
  store/                   validated local state and progression rules
  tests/                   unit and component integration tests
e2e/                       browser tests and official image fixture
scripts/download-models.mjs
scripts/generate-game-assets.mjs
scripts/capture-gameplay.mjs
scripts/measure-performance.mjs
```

The shell creates one game instance per run. A clamped delta clock updates and draws outside React; HUD updates are throttled. The canvas uses a 960x600 world and up to 2x pixel density. Inference has its own scheduler and adapts its frequency to elapsed processing time. A worker with transferable ImageBitmaps and OffscreenCanvas is attempted when supported. Incompatible worker initialization falls back to the main thread. GPU initialization falls back to CPU. Only one required model runs at a time. Hidden tabs suspend inference and pause games. Missing or stale tracking pauses play; resume requires tracking again.

MediaPipe integration was checked against [Google's hand guide](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js), [face guide](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js), [pose guide](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js), [gesture guide](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer/web_js), [object guide](https://ai.google.dev/edge/mediapipe/solutions/vision/object_detector/web_js), and the installed package types. Downloaded model metadata verifies gesture names and the object label allowlist used by the game.

## Verification commands

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

After building, `npm run test:e2e:production` runs an additional browser smoke test against the built files with the prepared security headers. It verifies actual camera calibration and worker inference under CSP, gameplay, saved results, and a production deep link.

Vitest covers scoring, collision sweeps, gesture thresholds, mapping, smoothing, poses, timers, difficulty, all ten games, progression, settings, profile, camera permission/cancellation, and loading failures. Playwright covers navigation, routes, actual fallback play, pause/restart/finish, saved results/settings, PNG export, mobile layouts, camera denial, and model failures. It also initializes all five actual models, detects a face in an official image, and drives the actual camera pipeline through a synthetic canvas stream. Synthetic inputs are not a physical webcam test. The audit suite also covers time-based smoothing, true score hysteresis, winks, tracking reacquisition, median calibration, camera aspect ratios, frame deduplication, hidden-tab suspension, worker bitmap cleanup, seated poses and capture-time reaction measurement.

For a reproducible visual/performance audit while the development server is running:

```sh
npm run capture:gameplay
npm run measure:performance
```

The first command launches every game at desktop and mobile sizes, saves real running-game screenshots under `artifacts/gameplay`, and regenerates the honest library thumbnails. ObjectHunt uses a local synthetic camera stream during automation; this is not a physical-webcam claim. The second command records frame timing for the three flagship games under local headless Chromium. Asset authorship and usage are listed in `ASSET_LICENSES.md`.

See IMPLEMENTATION_STATUS.md for measured results. Browser report: `playwright-report/index.html`. Screenshots: `artifacts/` and `test-results/`. CI runs the checks without deployment.

## Manual webcam checks before public release

1. Open on HTTPS or localhost in desktop Chrome/Edge. Deny permission, verify the actionable error, then allow and retry. Check camera selection with two cameras if available.
2. Enable each model family. Verify visible hands, face, wrists, gesture confidence, and supported household objects. Confirm face controls calibrate from your natural mouth/eye/head position.
3. Verify finger coordinates and mirrored preview match. Test gentle wrist reaches, head-neutral rearming, blink debounce, and pinch hysteresis at normal and low sensitivity.
4. Cover the camera or leave the frame. Verify pause without score/life penalties, reacquire tracking, and resume. Disconnect a USB camera and retry.
5. Pause, restart, hide the tab, finish, and navigate away. Verify the browser's camera indicator turns off on exit/finish. Audio must never start before an interaction.
6. Try glasses, different lighting, camera orientations, seated play, high DPI, phone portrait/landscape, reduced motion, and low quality. Try Safari/Firefox/mobile on actual devices.
7. Review body-game space warnings and BlinkBattle breaks. Do not use forceful or uncomfortable movements.

## Camera troubleshooting

Allow video in site permissions; use HTTPS or localhost; close other camera apps. If a camera ID is stale choose Default in Settings. Run `npm run models:download` after installing dependencies and verify `/models/face.task` and `/wasm/vision_wasm_internal.wasm` return binary files. A model-loading error must not return application HTML for a missing asset. Retry after a network error. CPU inference can be slower; use reduced graphics or alternative controls.

## Privacy and security

No frame recording, uploads, facial identification, analytics, or backend requests. Inference data is ephemeral; only current normalized inputs and calibration values are retained in memory. LocalStorage stores a validated versioned schema. Delete all local data removes only the Kinecade key after confirmation. Browser caches and permissions remain under browser control.

Runtime assets, models, and fonts use the hosting origin. The download script contacts Google's official storage before build. Your hosting provider may keep normal access logs. CSP permits local scripts, WebAssembly, workers, local fonts, blob media/downloads, and inline presentation styles. Camera permission is restricted to the site's origin; microphone, geolocation and display capture are disabled by the prepared headers. No secrets are needed. The optional public VITE_SITE_URL controls production canonical URLs and indexing.

## Build and optional deployment

No deployment has been performed. A static production build is prepared:

```sh
npm ci
npm run models:download
npm run build
npm run preview
```

When you choose to deploy, import the repository into Vercel using `vercel.json`. Use Node 22 and the included build command. It downloads and verifies model assets, builds the client, and prerenders 21 routes into `dist`. Clean URLs serve the generated HTML directly; unknown paths use `404.html` with a real 404 response. Binary assets never use an application fallback. Security/cache headers are supplied. No deployment has been performed here.

Set **VITE_SITE_URL** to your real HTTPS origin in the production environment, for example the full URL of your chosen custom domain, with no subpath. Then rebuild. It is a public URL, not a secret. Leave it empty until the domain is known. Missing origins and Vercel preview/development builds stay **noindex** and receive an empty sitemap. No production host is guessed. Indexing also requires SITE_INDEXING=true. Keep it disabled outside production. Only public search-ownership verification tokens belong in the documented VITE_ token fields; never put credentials in VITE_ variables.

`npm run build` now includes asset generation, strict TypeScript checks, client build, temporary SSR bundle, and static rendering. `.ssr` is build-time-only and is not deployed. Prerendering resolves lazy routes and emits visible markup without inline streaming scripts. React hydrates the HTML with the existing client router and restores local progress afterward. Game interaction still requires JavaScript.

For another host, serve extensionless routes from matching `.html` files, use the supplied `404.html` for unknown URLs, and copy the security headers. Avoid rewriting missing `/models`, `/wasm`, or `/assets` requests to `index.html`.

## SEO, AEO and app assets

Current reports: [audit](SEO-AUDIT.md), [implementation](SEO-IMPLEMENTATION.md), [scorecard](SEO-SCORECARD.md), [deployment checklist](SEO-DEPLOYMENT-CHECKLIST.md) and [monitoring](SEO-MONITORING.md). Run `npm run seo:check` after a build and `npm run seo:lighthouse` for local lab reports. The CI workflow tests both disabled indexing and an indexable reserved test origin. Do not deploy that test origin.

Route-specific titles, descriptions, canonical URLs, Open Graph/Twitter tags, PNG social artwork, and truthful structured data live under `src/seo`. The build generates a sitemap from public routes. Profile, settings, personal scores, daily progress and achievements are noindex and excluded from the sitemap. Unknown pages are noindex.

Public pages are readable without JavaScript. The instructions page contains visible FAQ answers reused verbatim in FAQ JSON-LD. Game pages describe actual control methods and include VideoGame/SoftwareApplication information without fabricated ratings or reviews. Search demand or rich-result eligibility is not claimed. No llms.txt was added because this is a playable arcade, not a documentation/API knowledge base.

Original app icons, Apple icon, SVG favicon, a 1200x630 PNG social image, and a manifest are generated by `scripts/generate-assets.mjs`. There is no service worker, offline claim, or user-data caching. Browser caches handle public model/WASM files using the prepared headers.

See `PRODUCTION_READINESS.md` for the audit findings, fixes, intent map, actual checks, and release limitations.

## Limitations and next work

Physical webcam and multi-device testing remains a manual release gate. CV accuracy depends on lighting, visibility, camera geometry, and the device. Main-thread inference fallback can cause dropped frames. The local headless-Chromium audit reached the 60 Hz cap in the three flagship fallback runs, but this is not a promise for physical camera inference, phones, batteries, or other GPUs. No Lighthouse score is claimed. Object detection recognizes only the pretrained label set. PoseRush measures upper-body angles, not health, full-body correctness, or posture. Canvas games require vision and/or specific motor input; this is not a claim of full accessibility. Local scores are not a secure competitive global leaderboard, and clearing site storage loses progress. Music, accounts, multiplayer, arbitrary-drawing AI recognition, and cloud synchronization are intentionally absent.

Next improvements should follow physical-device feedback: better personalized calibration, additional safe poses, inference performance measurements, keyboard drawing tools, and broader browser coverage.

### Optional Discord visitor notifications

Deploy on Vercel with Node.js 22.19+. Set DISCORD_WEBHOOK_URL, VISIT_SITE_ORIGIN (exact production origin, no trailing slash), UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, and VISIT_HASH_SECRET (a long random server-only secret). Use an Upstash Redis database for persistent deduplication. No secrets use the VITE_ prefix. The endpoint is disabled without configuration and only trusts Vercel's IP header. Each distinct IP sends one alert while its Redis key remains; deleting keys or rotating the secret resets this history. Shared networks share an IP. Failed delivery can retry on a later visit; this is not guaranteed or exactly-once delivery. Configure Vercel firewall rate limits for /api/visit to bound public traffic. Local Vite does not run the serverless endpoint. Camera processing stays local. No deployment or live notification is performed by installation.

Run `npm run test:notifications` for SDK integration tests with simulated Redis and Discord responses. CI runs these tests; they send no live messages. For a live preview test, configure all five variables for that Vercel Preview environment and set `VISIT_SITE_ORIGIN` to the exact preview origin you open (a stable branch alias avoids changing it with every deployment). Open the site from a new public IP, check Discord, then refresh to confirm no repeat alert. Incognito mode does not change an IP address. In the Network panel, inspect `POST /api/visit`: 403 means an origin mismatch, 503 means storage or delivery failed, and 204 can mean delivered, already seen, or disabled/missing configuration. A 204 alone is not proof of Discord delivery. For production, use the production origin and production environment variables.
