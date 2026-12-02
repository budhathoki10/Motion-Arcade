import type { ArcadeGame, GameId, GameOptions } from '../types';
import { TextureManager } from '../engine/rendering/TextureManager';
const loaders = {
  'air-slice': () => import('./air-slice'),
  'face-fly': () => import('./face-fly'),
  'finger-shot': () => import('./finger-shot'),
  'air-box': () => import('./air-box'),
  'pose-rush': () => import('./pose-rush'),
  'air-sketch': () => import('./air-sketch'),
  'gesture-battle': () => import('./gesture-battle'),
  'head-runner': () => import('./head-runner'),
  'object-hunt': () => import('./object-hunt'),
  'blink-battle': () => import('./blink-battle'),
};
export async function createGame(id: GameId, options: GameOptions): Promise<ArcadeGame> {
  const module = await loaders[id]();
  // Pixi owns GPU textures; do not also decode a second Canvas bitmap pack.
  const assets = (module.default.prototype as ArcadeGame).renderPixi
    ? undefined
    : await TextureManager.acquire(id);
  try {
    return new module.default({ ...options, assets });
  } catch (error) {
    assets?.release();
    throw error;
  }
}
