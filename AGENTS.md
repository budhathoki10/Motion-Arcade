# MotionArcade engineering guide

## Scope and conventions

Use React, TypeScript strict mode, npm, and Vite. Keep the package lockfile and exact package versions. Format with Prettier. Preserve user changes. Do not publish or deploy unless explicitly requested.

## Architecture

- `src/games` contains one module per game. Use normalized input and the shared `ArcadeGame` lifecycle. Canvas world coordinates are 960 by 600; pointer mapping must use the displayed canvas bounds.
- `src/engine` owns the frame clock, collision helpers, procedural audio, particles, and render helpers. Never create animation loops on React renders.
- `src/vision` owns camera permission, model initialization, calibration, adapters, and inference. Use the worker when compatible; retain an adaptive main-thread fallback.
- `src/store/progress.ts` is the versioned, validated persistence boundary. Demonstration scores must stay separate from actual progress. Never fabricate users or records.
- Route components load lazily. Models load only after an explicit camera action. Never request microphone access, send frames over the network, or store biometric histories.

## Model rules

Pin the MediaPipe package, copy its matching WASM, and use verified official model URLs in `scripts/download-models.mjs`. Check installed types before changing result adapters. Update THIRD_PARTY_LICENSES.md if dependencies or assets change. Keep `e2e/fixtures` out of the public build.

## Game implementation

Support start, countdown, pause, resume, restart, finish, and cleanup. Use delta time, clamped after inactivity. Score each entity only once. Provide real fallback controls where feasible. Mark demonstration input explicitly. Pause safely on stale or missing tracking. Keep movement gentle, achievable, and optional where possible.

## Verification and definition of done

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e`, and `npm run build`. Tests must exercise real logic, including deterministic synthetic tracking, model failures, and lifecycle cleanup. Review desktop and mobile screenshots and actual browser states. Do not call mocked camera tests physical-webcam verification. Update IMPLEMENTATION_STATUS.md with actual results and remaining manual checks. Keep deployment preparation separate from publishing.
