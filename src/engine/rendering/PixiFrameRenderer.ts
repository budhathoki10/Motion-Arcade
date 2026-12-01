// Pixi's CSP-safe uniform adapters avoid generated JavaScript functions.
import 'pixi.js/unsafe-eval';
import {
  Application,
  Assets,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
} from 'pixi.js';
import type { GameId, GraphicsQuality, Point } from '../../types';
import { H, W } from '../base';
import { qualityScale } from '../PerformanceManager';

export type PixiLayer = 'back' | 'front' | 'add';

export type PixiSpriteOptions = {
  rotation?: number;
  alpha?: number;
  tint?: string | number;
  blend?: 'normal' | 'add';
  crop?: 'left' | 'right';
};

export interface PixiFrame {
  begin(): void;
  background(): void;
  sprite(
    index: number,
    columns: number,
    sourceSize: number,
    x: number,
    y: number,
    width: number,
    height?: number,
    options?: PixiSpriteOptions,
  ): void;
  shadow(x: number, y: number, width: number, opacity?: number): void;
  ellipse(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string | number,
    alpha?: number,
    layer?: PixiLayer,
  ): void;
  rect(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string | number,
    alpha?: number,
    layer?: PixiLayer,
  ): void;
  line(
    from: Point,
    to: Point,
    color: string | number,
    width?: number,
    alpha?: number,
    layer?: PixiLayer,
  ): void;
  poly(points: Point[], color: string | number, alpha?: number, layer?: PixiLayer): void;
  arc(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    color: string | number,
    width?: number,
    alpha?: number,
  ): void;
  vignette(strength?: number): void;
  label(
    value: string,
    x: number,
    y: number,
    size?: number,
    color?: string | number,
    align?: 'left' | 'center' | 'right',
  ): void;
  render(): void;
  setQuality(quality: GraphicsQuality): void;
  destroy(): Promise<void>;
}

const pixiGames = new Set<GameId>([
  'air-slice',
  'face-fly',
  'finger-shot',
  'air-box',
  'head-runner',
]);

export function usesPixiRenderer(id: GameId) {
  return pixiGames.has(id);
}

export class PixiFrameRenderer implements PixiFrame {
  private app = new Application();
  private urls: string[] = [];
  private textures = new Map<string, Texture>();
  private frames = new Map<string, Texture>();
  private backgroundSprite = new Sprite();
  private back = new Graphics();
  private sprites = new Container();
  private front = new Graphics();
  private additive = new Graphics();
  private labels = new Container();
  private vignetteSprite = new Sprite();
  private vignetteTexture?: Texture;
  private spritePool: Sprite[] = [];
  private textPool: Text[] = [];
  private spriteIndex = 0;
  private textIndex = 0;
  private quality: GraphicsQuality;
  private destroyed = false;
  private initialized = false;

  private constructor(
    private canvas: HTMLCanvasElement,
    private id: GameId,
    quality: GraphicsQuality,
  ) {
    this.quality = quality;
  }

  static async create(canvas: HTMLCanvasElement, id: GameId, quality: GraphicsQuality) {
    const frame = new PixiFrameRenderer(canvas, id, quality);
    try {
      await frame.init();
    } catch (error) {
      await frame.destroy();
      throw error;
    }
    return frame;
  }

  private async init() {
    const resolution = Math.min(devicePixelRatio || 1, qualityScale[this.quality]);
    await this.app.init({
      canvas: this.canvas,
      width: W,
      height: H,
      resolution,
      autoDensity: false,
      autoStart: false,
      antialias: this.quality === 'high',
      background: '#07100e',
      backgroundAlpha: 1,
      preference: ['webgl', 'canvas'],
      powerPreference: 'high-performance',
      eventMode: 'none',
      hello: false,
    });
    this.app.ticker.stop();
    this.initialized = true;
    this.canvas.dataset.renderer = 'pixijs';
    this.additive.blendMode = 'add';
    for (const name of ['background', 'atlas']) {
      const url = `/game-assets/${this.id}/${name}.webp`;
      this.urls.push(url);
      this.textures.set(name, await Assets.load<Texture>(url));
    }
    this.backgroundSprite.anchor.set(0);
    this.backgroundSprite.width = W;
    this.backgroundSprite.height = H;
    const gradientCanvas = document.createElement('canvas');
    gradientCanvas.width = W;
    gradientCanvas.height = H;
    const gradientContext = gradientCanvas.getContext('2d')!;
    const gradient = gradientContext.createRadialGradient(
      W / 2,
      H * 0.44,
      80,
      W / 2,
      H / 2,
      W * 0.67,
    );
    gradient.addColorStop(0, 'rgba(0,0,0,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,1)');
    gradientContext.fillStyle = gradient;
    gradientContext.fillRect(0, 0, W, H);
    this.vignetteTexture = Texture.from(gradientCanvas);
    this.vignetteSprite.texture = this.vignetteTexture;
    this.app.stage.addChild(
      this.backgroundSprite,
      this.back,
      this.sprites,
      this.front,
      this.additive,
      this.vignetteSprite,
      this.labels,
    );
    this.background();
  }

  begin() {
    this.spriteIndex = 0;
    this.textIndex = 0;
    this.back.clear();
    this.front.clear();
    this.additive.clear();
    for (const sprite of this.spritePool) sprite.visible = false;
    for (const label of this.textPool) label.visible = false;
  }

  background() {
    const texture = this.textures.get('background');
    if (texture) {
      this.backgroundSprite.texture = texture;
      this.backgroundSprite.width = W;
      this.backgroundSprite.height = H;
    }
  }

  private frame(index: number, columns: number, sourceSize: number, crop?: 'left' | 'right') {
    const key = `${index}:${columns}:${sourceSize}:${crop ?? 'full'}`;
    let texture = this.frames.get(key);
    if (!texture) {
      const atlas = this.textures.get('atlas');
      if (!atlas) return Texture.EMPTY;
      texture = new Texture({
        source: atlas.source,
        frame: new Rectangle(
          (index % columns) * sourceSize + (crop === 'right' ? sourceSize / 2 : 0),
          Math.floor(index / columns) * sourceSize,
          crop ? sourceSize / 2 : sourceSize,
          sourceSize,
        ),
      });
      this.frames.set(key, texture);
    }
    return texture;
  }

  sprite(
    index: number,
    columns: number,
    sourceSize: number,
    x: number,
    y: number,
    width: number,
    height = width,
    options: PixiSpriteOptions = {},
  ) {
    let sprite = this.spritePool[this.spriteIndex++];
    if (!sprite) {
      sprite = new Sprite();
      sprite.anchor.set(0.5);
      this.spritePool.push(sprite);
      this.sprites.addChild(sprite);
    }
    sprite.visible = true;
    sprite.texture = this.frame(index, columns, sourceSize, options.crop);
    sprite.position.set(x, y);
    sprite.width = width;
    sprite.height = height;
    sprite.rotation = options.rotation ?? 0;
    sprite.alpha = options.alpha ?? 1;
    sprite.tint = options.tint ?? 0xffffff;
    sprite.blendMode = options.blend ?? 'normal';
  }

  private graphics(layer: PixiLayer) {
    return layer === 'back' ? this.back : layer === 'add' ? this.additive : this.front;
  }

  shadow(x: number, y: number, width: number, opacity = 0.32) {
    this.back.ellipse(x, y, width / 2, width / 7).fill({ color: 0x000000, alpha: opacity });
  }

  ellipse(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string | number,
    alpha = 1,
    layer: PixiLayer = 'front',
  ) {
    this.graphics(layer)
      .ellipse(x, y, width / 2, height / 2)
      .fill({ color, alpha });
  }

  rect(
    x: number,
    y: number,
    width: number,
    height: number,
    color: string | number,
    alpha = 1,
    layer: PixiLayer = 'front',
  ) {
    this.graphics(layer).rect(x, y, width, height).fill({ color, alpha });
  }

  line(
    from: Point,
    to: Point,
    color: string | number,
    width = 4,
    alpha = 1,
    layer: PixiLayer = 'front',
  ) {
    this.graphics(layer)
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ color, width, alpha, cap: 'round' });
  }

  poly(points: Point[], color: string | number, alpha = 1, layer: PixiLayer = 'back') {
    this.graphics(layer)
      .poly(
        points.flatMap((point) => [point.x, point.y]),
        true,
      )
      .fill({ color, alpha });
  }

  arc(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    color: string | number,
    width = 3,
    alpha = 1,
  ) {
    this.front.arc(x, y, radius, start, end).stroke({ color, width, alpha, cap: 'round' });
  }

  vignette(strength = 0.5) {
    this.vignetteSprite.alpha = strength;
  }

  label(
    value: string,
    x: number,
    y: number,
    size = 22,
    color: string | number = '#f3f3ed',
    align: 'left' | 'center' | 'right' = 'center',
  ) {
    let label = this.textPool[this.textIndex++];
    if (!label) {
      label = new Text({ style: { fontFamily: 'Space Grotesk, sans-serif', fontWeight: '600' } });
      this.textPool.push(label);
      this.labels.addChild(label);
    }
    label.visible = true;
    if (label.text !== value) label.text = value;
    if (label.style.fontSize !== size) label.style.fontSize = size;
    if (label.style.fill !== color) label.style.fill = color;
    label.anchor.set(align === 'left' ? 0 : align === 'right' ? 1 : 0.5, 0.5);
    label.position.set(x, y);
  }

  render() {
    this.app.renderer.render(this.app.stage);
  }

  setQuality(quality: GraphicsQuality) {
    if (quality === this.quality) return;
    this.quality = quality;
    const resolution = Math.min(devicePixelRatio || 1, qualityScale[quality]);
    this.app.renderer.resize(W, H, resolution);
  }

  async destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const texture of this.frames.values()) texture.destroy(false);
    this.frames.clear();
    this.vignetteTexture?.destroy(true);
    if (this.initialized)
      this.app.destroy(
        { removeView: false },
        { children: true, texture: false, textureSource: false },
      );
    await Promise.all(this.urls.map((url) => Assets.unload(url)));
  }
}
