import type { GameId } from '../../types';

type Texture = CanvasImageSource & { close?: () => void };
type Entry = { refs: number; promise: Promise<Map<string, Texture>>; timer?: number };

const manifests: Partial<Record<GameId, string[]>> = {
  'air-slice': ['background', 'atlas'],
  'head-runner': ['background', 'atlas'],
  'finger-shot': ['background', 'atlas'],
  'face-fly': ['background', 'atlas'],
  'air-box': ['background', 'atlas'],
  'pose-rush': ['background', 'atlas'],
  'air-sketch': ['background'],
  'gesture-battle': ['background', 'atlas'],
  'object-hunt': ['background', 'atlas'],
  'blink-battle': ['background'],
};

export class GameAssetPack {
  constructor(
    readonly id: GameId,
    private textures: Map<string, Texture>,
    private releasePack: () => void,
  ) {}
  get(name: string) {
    return this.textures.get(name);
  }
  release() {
    this.releasePack();
  }
}

async function decode(url: string): Promise<Texture> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Game artwork failed to load (${response.status}).`);
  const blob = await response.blob();
  if ('createImageBitmap' in globalThis) return createImageBitmap(blob);
  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('The browser could not decode game artwork.'));
    };
    image.src = objectUrl;
  });
}

export class TextureManager {
  private static cache = new Map<GameId, Entry>();
  static async acquire(id: GameId) {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test')
      return new GameAssetPack(id, new Map(), () => {});
    let entry = this.cache.get(id);
    if (!entry) {
      const names = manifests[id] ?? ['background'];
      entry = {
        refs: 0,
        promise: Promise.all(
          names.map(
            async (name) => [name, await decode(`/game-assets/${id}/${name}.webp`)] as const,
          ),
        ).then((textures) => new Map(textures)),
      };
      this.cache.set(id, entry);
    }
    if (entry.timer) window.clearTimeout(entry.timer);
    entry.refs++;
    const textures = await entry.promise;
    let released = false;
    return new GameAssetPack(id, textures, () => {
      if (released) return;
      released = true;
      const current = this.cache.get(id);
      if (!current) return;
      current.refs = Math.max(0, current.refs - 1);
      if (!current.refs)
        current.timer = window.setTimeout(() => {
          if (current.refs) return;
          void current.promise.then((items) => items.forEach((texture) => texture.close?.()));
          this.cache.delete(id);
        }, 30_000);
    });
  }
}
