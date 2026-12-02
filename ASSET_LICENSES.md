# Kinecade game asset licences

Kinecade does not hotlink game artwork and does not include copied commercial game assets.
All files listed below are stored locally and loaded only by the game that uses them.

| Asset group                                                  | Source and author                                                                                                                | Licence / permission                                          | Attribution   | Usage                                                      |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | ------------- | ---------------------------------------------------------- |
| AirSlice fruit and bomb atlas                                | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/air-slice/atlas.webp`                  |
| HeadRunner vehicle atlas                                     | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/head-runner/atlas.webp`                |
| FingerShot spacecraft, asteroid, shield and explosion atlas  | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/finger-shot/atlas.webp`                |
| FaceFly eagle and cliff atlas                                | Original asset generated specifically for Kinecade with OpenAI image generation; white-key removal is performed locally          | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/face-fly/atlas.webp`                   |
| AirBox glove and training-equipment atlas                    | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/air-box/atlas.webp`                    |
| PoseRush athlete pose atlas                                  | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/pose-rush/atlas.webp`                  |
| GestureBattle hand atlas                                     | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/gesture-battle/atlas.webp`             |
| ObjectHunt household-object atlas                            | Original asset generated specifically for Kinecade with OpenAI image generation, directed and integrated by the Kinecade project | Project-owned output under the applicable OpenAI output terms | None required | `public/game-assets/object-hunt/atlas.webp`                |
| Kitchen, highway, valley, gym, studio and arena plates       | Original assets generated specifically for Kinecade with OpenAI image generation, then cropped and compressed locally            | Project-owned output under the applicable OpenAI output terms | None required | Six matching `public/game-assets/*/background.webp` files  |
| Space, light studio, object scanner and blink scanner plates | Original procedural SVG compositions rasterised locally by `scripts/generate-game-assets.mjs`                                    | Original Kinecade project work                                | None required | Four matching `public/game-assets/*/background.webp` files |
| Gameplay thumbnails                                          | Captured from the implemented games by `scripts/capture-gameplay.mjs`; no promotional mockups                                    | Original Kinecade project work                                | None required | `public/game-assets/thumbnails/*.webp`                     |

The PNG source atlases and environment plates are retained in `assets/source` for reproducible
optimisation. The app uses compressed WebP derivatives. No image-generation service is called by
the application at runtime.

MediaPipe models, fonts, libraries and other third-party software remain documented separately in
`THIRD_PARTY_LICENSES.md`.

The 400 px responsive thumbnails and `public/social/games/*.png` sharing images are resized/composited derivatives of those same gameplay captures, generated by `scripts/generate-assets.mjs`. They retain the original source permissions and require no additional attribution.
