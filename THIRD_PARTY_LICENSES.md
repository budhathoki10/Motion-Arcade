# Third-party licenses and sources

Kinecade game graphics, SVG illustrations, gameplay code, and synthesized sound effects were created for this project. No copyrighted game art or music was copied.

## Runtime dependencies

| Dependency                                                 | License                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------- |
| PixiJS 8.23.0                                              | MIT                                                         |
| React / React DOM                                          | MIT                                                         |
| React Router                                               | MIT                                                         |
| Zustand                                                    | MIT                                                         |
| Lucide React                                               | ISC; icon contributions may retain Lucide's license notices |
| Tailwind CSS                                               | MIT                                                         |
| Google MediaPipe Tasks Vision                              | Apache-2.0                                                  |
| Inter / Space Grotesk fonts distributed through Fontsource | SIL Open Font License 1.1; Fontsource packaging MIT         |

Sharp is used only at build time to rasterize original SVG assets, under Apache-2.0. Its bundled libvips components retain their upstream LGPL-2.1-or-later and third-party notices.

Build/test tools include TypeScript under Apache-2.0, Playwright under Apache-2.0, and Vite, Vitest, ESLint, Testing Library, Prettier, and jsdom under MIT. The exact versions and complete transitive dependency tree are recorded in package-lock.json. Preserve the license files packaged with dependencies when redistributing source or binaries. This document is a source and license inventory, not a replacement for upstream terms.

## Pretrained models and WebAssembly

Models are unmodified, versioned Google MediaPipe artifacts downloaded by `scripts/download-models.mjs` from `https://storage.googleapis.com/mediapipe-models/`:

- `hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`
- `face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- `pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`
- `gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task`
- `object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite`

These official pretrained models are distributed for use through MediaPipe under the applicable model cards and Apache-2.0 terms referenced in Google's model documentation. Retain upstream notices and review those cards for intended-use restrictions before redistribution. The generated model manifest contains the exact download URLs and local checksums. WASM/loader files are copied directly from `@mediapipe/tasks-vision@0.10.32`, which includes Apache-2.0 notices. No model was trained or modified in this project.

Official documentation/model cards:

- https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
- https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker
- https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
- https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer
- https://ai.google.dev/edge/mediapipe/solutions/vision/object_detector
- https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE

ObjectHunt uses a safe subset of the model's embedded COCO-derived `labels.txt`: bottle, cup, book, chair, and cell phone. GestureBattle uses verified embedded labels Closed_Fist, Open_Palm, and Victory.

## Test fixture

`e2e/fixtures/portrait.jpg` is Google's public MediaPipe test image from https://storage.googleapis.com/mediapipe-assets/portrait.jpg, used solely to verify real face inference in tests. It is not shown as a Kinecade player, testimonial, or product asset and is not copied into the production build. Source repository context: https://github.com/google-ai-edge/mediapipe/tree/master/mediapipe/tasks/testdata/vision. Retain Google's Apache-2.0 source attribution when redistributing test data and verify the relevant asset terms for any other use.

# SEO verification and optional performance instrumentation

`@axe-core/playwright` (MPL-2.0), Lighthouse (Apache-2.0) and their development dependencies are used only for local/CI checks, not shipped to players. `web-vitals` (Apache-2.0) is lazy-loaded only when local performance events are enabled. It does not transmit data in this application. Responsive thumbnails and game-specific social images derive from the existing project gameplay captures; their source and usage remain documented in ASSET_LICENSES.md.

## @kushal_b/devnotify 1.0.0

MIT licensed. Server-only Discord notification SDK; no runtime dependencies. See node_modules/@kushal_b/devnotify/LICENSE.

The 96px PNG favicon and 48px ICO fallback are generated from Kinecade's original SVG mark with Sharp. No third-party artwork was added.
