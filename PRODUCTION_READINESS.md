# MotionArcade production-readiness audit

> Current desktop revision: see [PIXI_MIGRATION.md](PIXI_MIGRATION.md). Five games now use PixiJS 8.23.0 and all ten require camera input. The alternative-control and Canvas-only descriptions below document the earlier release and are superseded by this revision. Mobile gameplay work is deferred. Earlier size and FPS measurements must not be treated as current PixiJS results.

Audit completed locally on 2026-12-01. The code, design revision and automated verification are complete. **Not deployed.** Production-domain configuration and physical webcam/device checks remain explicit release tasks.

## Verified quality gate

| Check                       | Actual result                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Strict TypeScript           | Passed                                                                                                          |
| ESLint                      | Passed; generated `.ssr` and third-party WASM are excluded, application/test sources remain checked             |
| Vitest / Testing Library    | 82 passed across 12 files                                                                                       |
| Playwright functional suite | 32 passed in Chromium                                                                                           |
| Production browser suite    | 2 passed, including JavaScript-disabled content and actual model/worker inference under CSP                     |
| Production build            | Passed; 21 visible HTML routes generated                                                                        |
| Formatting                  | Checked with Prettier                                                                                           |
| Production dependency audit | 0 reported vulnerabilities at audit time                                                                        |
| Secret-pattern source scan  | No matching credential/private-key patterns found; this is not a guarantee against every possible secret format |

The previous failures were investigated and corrected. Tests were not disabled. The audit caught rendering that was present in HTML but hidden behind React's streaming reveal script, preview routes missing security headers, a static heading whitespace issue, a browser test that assumed a game could not finish naturally during dragging, and a paused HUD that could display a late score update. Pause now flushes the exact stopped snapshot immediately.

## Visual and interaction revision

The purple theme, generic gradient backplates and decorative body-tracking mockup were removed. The interface uses charcoal/olive neutrals, warm white text and one lime action accent. Game content keeps useful colors for fruit, enemies, signals and targets without turning the shell into a neon dashboard.

The homepage now leads with a named playable game and a screenshot from its actual running canvas. All library cards use captured gameplay rather than separate promotional mockups. Cards have stronger titles, readable descriptions and quieter metadata. The motion mark, navigation, buttons, HUD scores, calibration/loading states, achievement feedback and profile/settings screens share the same identity. CSS hover/press transitions replace the runtime Motion dependency. Reduced-motion settings still apply.

Desktop and phone browser screenshots were inspected during the revision. A dedicated audit launched all ten games, captured each running 960×600 canvas at desktop size, captured each full mobile page at 390×844, and generated the final thumbnails from those canvases. The existing responsive suite still covers homepage widths of 375, 390, 430, 768, 1280 and 1440 pixels, mobile navigation, pause screens and overflow. Menus support Escape/focus return; confirmation dialogs have an accessible name; mobile icon actions have 44-pixel targets. Canvas games still have visual and movement accessibility limitations.

## Computer vision findings and fixes

| Finding                                                                   | Fix and deterministic coverage                                                                                                          |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Mouth/blink hysteresis was applied to a boolean value                     | Continuous blendshape scores now use separate activation/release thresholds, temporal debounce and a neutral sample before activation   |
| A wink could be averaged into a blink                                     | Blink activation requires both eye scores; tests cover winks, transient spikes and cooldown                                             |
| Cursor smoothing depended on inference frame count                        | Exponential smoothing uses elapsed camera-frame time; equivalent responses are tested at different sample rates                         |
| Pinch distance ignored camera aspect ratio                                | Distances use aspect-corrected normalized coordinates divided by palm size; invalid/degenerate coordinates are rejected                 |
| A low handedness probability was confused with landmark quality           | Handedness is no longer treated as landmark-presence confidence; model presence thresholds and valid landmarks determine tracking       |
| Calibration used a single noisy frame                                     | A bounded recent sample window uses median neutral positions/expression baselines; closed-eye/open-mouth calibration is rejected        |
| Reacquisition could trigger stale movement or draw a long connecting line | Loss resets filters and signal gates; pause/resume clears queued actions and stroke state; head controls require neutral rearming       |
| Wrist velocity used render-frame duration                                 | Velocity is calculated from successive camera samples and normalized against shoulder width; both wrists are smoothed                   |
| Seated poses depended on visible hips                                     | Visible upper-body joints can use a vertical torso reference when hips are out of frame; full-body accuracy is not claimed              |
| Object boxes assumed 640x480                                              | Boxes are normalized using actual input dimensions, mirrored once, and rendered on an overlay matching the video dimensions             |
| Inference frequency imposed unnecessary latency                           | Adaptive scheduling starts near 30 Hz, is bounded by measured processing cost, skips repeated video frames, and suspends in hidden tabs |
| Late/duplicate samples and paused events could activate controls          | Duplicate/out-of-order samples are rejected, stale input pauses before game update, and paused events are not queued for resume         |
| Worker transfer failure could retain a bitmap/timer                       | Failed transfers clear pending timers and close bitmaps; late bitmap creation after stop is also tested                                 |
| Camera teardown retained element/listener references                      | Stop removes ended listeners, clears the owned video source and stops tracks. Stale playback failure cannot stop a newer stream         |
| Reaction score used a clamped game clock                                  | BlinkBattle uses monotonic event/capture time and rejects pre-cue events; deterministic tests keep a controllable clock                 |

GPU initialization falls back to CPU. Worker initialization falls back to the main thread. One model is loaded for the current game. Official model URLs, package/WASM versions and SHA-256 verification remain pinned. No webcam images, identity embeddings, or landmark histories are persisted.

## Game-by-game audit

| Game          | Audit outcome                                                                                                                                                    |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AirSlice      | Photoreal fruit/bomb atlas and kitchen plate, rotating launches, aligned halves, juice/debris and blade glow added; swept collisions and single awards preserved |
| FaceFly       | Realistic animated eagle/cliff sprites and mountain-valley atmosphere added; mouth gating and nod neutral rearm remain verified                                  |
| FingerShot    | Metallic ships, asteroids, shields, explosions, twin lasers, parallax and banking added; projectile, boss/shield and pinch logic preserved                       |
| AirBox        | Real gym plate, gloves, pads, impact particles and camera shake added; wrist speed, visibility, seated reach and accuracy logic retained                         |
| PoseRush      | Twelve realistic adult reference-pose sprites replace stick figures as the primary art; joint-angle evaluation remains rendering-independent                     |
| AirSketch     | Cinematic studio and solid/neon/fire/ink/rainbow brushes added; erase/scoring bounds, undo/redo, PNG export and tracking reset remain verified                   |
| GestureBattle | Realistic hand sprites and arena reveal added; stable recognition, independent opponent choice and inter-round rearm preserved                                   |
| HeadRunner    | Photoreal vehicles/sunset plate and pseudo-3D curved road projection added; head calibration, safe lanes, coins, shields and touch fallback preserved            |
| ObjectHunt    | The mirrored webcam is now the primary playfield under a scan HUD with realistic reference art; actual labels, confidence/hold, timer and skip remain intact     |
| BlinkBattle   | Restrained biometric scanner and cue pulse added; bilateral debounce, capture-time score, pre-cue rejection and reaction best remain verified                    |

All nine alternative-control modes were exercised through countdown, pause, frozen score, resume, finish and stored result. Other functional coverage includes navigation, all game routes, settings/profile persistence, deletion confirmation, achievements/challenges, PNG export, fullscreen failure, text sharing, camera denial and model-load failure.

## SEO and AEO implementation

| Intent                                                           | Page/content                                                          |
| ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| Free webcam / camera-controlled browser games                    | Home and game library                                                 |
| Specific hand, face, body and object game controls               | Ten individual game routes                                            |
| How camera games work; playing without a webcam; fixing tracking | Instructions and visible FAQ answers                                  |
| Brand information and camera privacy                             | About and privacy pages                                               |
| Personal/local progress                                          | Profile, scores, achievements and challenges are deliberately noindex |

The mapping is based on the actual product, not invented search-volume or ranking claims. There is no geographic targeting or fabricated local business entity.

Every public route has a distinct title/description, appropriate canonical when configured, Open Graph/Twitter metadata and truthful JSON-LD. The FAQ schema uses the same answers as the visible page. Game schema contains no invented ratings, reviews or users. A 1200x630 PNG social image and local icons are generated from original brand artwork. Rich results or AI citations are not guaranteed.

The build emits readable, visible static HTML for 21 routes, then the existing React app handles interaction. No JavaScript is required to read public content. Local pages and unknown routes are noindex; public routes alone populate the sitemap. Unknown URLs and missing model files return 404 in the production preview, and Vercel serves generated clean URLs with its static 404 page.

**Current domain state:** no production URL was supplied. The final build intentionally remains noindex with an empty sitemap. Set `VITE_SITE_URL` to your real HTTPS origin and rebuild. Vercel preview/development environments remain noindex even when a production origin is configured. No staging URL or guessed domain is emitted as canonical.

No llms.txt was added. A maintained documentation/API corpus does not exist here; accurate visible answers and crawlable product pages are the useful AEO work. No service worker was added, so local player data, API mutations or private pages are not cached by an unproven offline strategy.

Technical references used for the implementation:

- [Google JavaScript SEO guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google software-application structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Google robots guidance](https://developers.google.com/search/docs/crawling-indexing/robots/intro), including the distinction between crawl blocking and noindex
- [MediaPipe web setup](https://developers.google.com/edge/mediapipe/solutions/setup_web) and the installed package types

## Performance, security and deployment

The initial JavaScript entry is **290.62 kB / 94.10 kB gzip**, previously 413.1 kB / 134.0 kB gzip. Route and game code remain lazy. Vision loads separately at 131.13 kB / 40.48 kB gzip; its worker is 126.78 kB. Five models in `dist/models` total 39,567,200 bytes and are not downloaded on the homepage. Runtime game art totals 4,451,891 bytes, including 251,512 bytes of honest gameplay thumbnails. Complete static output is 67,793,375 bytes (about 64.65 MiB), beneath the requested 150 MB preference.

Per-game art stays below 1 MB: AirBox 828,694 B; AirSlice 674,704 B; FingerShot 621,254 B; FaceFly 610,306 B; PoseRush 482,670 B; HeadRunner 400,858 B; GestureBattle 323,382 B; ObjectHunt 246,690 B; BlinkBattle 7,286 B; AirSketch 3,578 B. A reference-counted texture manager decodes only the selected game's assets and disposes unused bitmaps. Auto/Low/Medium/High modes change canvas pixel density and effect budgets; Auto can reduce or restore quality from measured frame timing. The existing Canvas 2D path was retained instead of adding PixiJS because it keeps the proven game lifecycle and avoids another renderer competing with MediaPipe; shared atlas, perspective, parallax, shadow, atmosphere and particle helpers provide the required 2.5D presentation.

The reproducible local headless-Chromium sample measured AirSlice, FingerShot and HeadRunner at the 60 Hz cap: 60.0 FPS, 16.67 ms average frame time, 16.7–16.8 ms p95 and zero retained frames over 20 ms across 175 frames per game. It used Auto graphics and synthetic fallback input against the local Vite server. This is real measured evidence for that environment, not a physical-camera, phone, battery, Lighthouse or cross-browser guarantee. Raw results are saved in `artifacts/performance.json`.

Hashed assets use immutable caching; models and WASM use bounded browser caching with revalidation. Runtime requests stay on the application origin. CSP permits same-origin scripts, WebAssembly, workers and local assets; microphone, geolocation and display capture are disabled. Camera permission is restricted to the app origin. LocalStorage is validated and reserved metric keys are rejected. No tracking scripts or backend were added.

Vercel configuration, static clean-route handling, CSP/security headers, locked dependencies, model verification, GitHub Actions checks and deployment instructions are prepared. CI now includes the production browser checks. Remote CI execution and hosted headers have not been verified because nothing was pushed or deployed.

## Remaining release limitations

1. **Physical webcam tests are still required.** Actual models were initialized and face landmarks were detected in an official fixture. A synthetic camera stream exercised calibration, loss/recovery and cleanup. This does not establish real-world accuracy for every hand, pose, gesture or object on your hardware.
2. Test real lighting, glasses, skin tones, camera frame rates/aspect ratios, seated movement, natural blinking, USB disconnect/reconnect and multi-camera selection. Confirm comfort and thresholds with players.
3. Automated browser coverage is Chromium on Windows. Safari, Firefox, iOS and Android hardware need manual validation; slower CPU fallback can still affect responsiveness.
4. Configure the actual production origin before expecting indexing. Submit the resulting sitemap and inspect live URLs after your deployment. No ranking, indexing or AEO citation outcome has been verified.
5. The app remains local-only. Scores are editable client data, not a trusted global leaderboard. Clearing site data loses progress. Canvas interaction is not fully accessible to all users.
