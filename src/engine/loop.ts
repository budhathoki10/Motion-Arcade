import type { ArcadeGame, Input, QualityPreference } from '../types';
import { gameDelta } from './math';
import { W, H } from './base';
import { PerformanceManager, qualityScale } from './PerformanceManager';
export class GameLoop {
  frame = 0;
  previous = 0;
  paused = true;
  fps = 0;
  disposed = false;
  lastPaint = 0;
  performance: PerformanceManager;
  private pixi?: import('./rendering/PixiFrameRenderer').PixiFrameRenderer;
  constructor(
    public canvas: HTMLCanvasElement,
    public game: ArcadeGame,
    public input: () => Input | null,
    public onFrame: () => void,
    quality: QualityPreference = 'high',
  ) {
    this.performance = new PerformanceManager(quality);
    this.game.setQuality?.(this.performance.quality);
  }
  async start() {
    let ctx: CanvasRenderingContext2D | null = null;
    if (this.game.renderPixi && this.game.pixiId) {
      const { PixiFrameRenderer } = await import('./rendering/PixiFrameRenderer');
      this.pixi = await PixiFrameRenderer.create(
        this.canvas,
        this.game.pixiId,
        this.performance.quality,
      );
    } else {
      ctx = this.canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');
    }
    if (this.disposed) {
      await this.pixi?.destroy();
      return;
    }
    this.previous = performance.now();
    const loop = (now: number) => {
      if (this.disposed) return;
      if (
        document.hidden ||
        ((this.paused || this.game.snapshot.over) && now - this.lastPaint < 120)
      ) {
        this.previous = now;
        this.frame = requestAnimationFrame(loop);
        return;
      }
      const paintDelta = now - this.lastPaint;
      this.lastPaint = now;
      const dt = gameDelta(now, this.previous);
      this.previous = now;
      this.fps = paintDelta > 0 ? Math.round(1000 / paintDelta) : 0;
      const quality =
        !this.paused && !this.game.snapshot.over
          ? this.performance.sample(this.fps, now)
          : this.performance.quality;
      this.game.setQuality?.(quality);
      if (!this.paused && !this.game.snapshot.over) {
        const input = this.input();
        if (input && !this.paused) this.game.update(dt, input);
      }
      if (this.pixi && this.game.renderPixi) {
        this.pixi.setQuality(quality);
        this.game.renderPixi(this.pixi);
        this.pixi.render();
      } else if (ctx) {
        const ratio = Math.min(devicePixelRatio || 1, qualityScale[quality]);
        if (this.canvas.width !== W * ratio || this.canvas.height !== H * ratio) {
          this.canvas.width = W * ratio;
          this.canvas.height = H * ratio;
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        this.game.render(ctx);
      }
      this.canvas.dataset.lastPaint = String(now);
      this.onFrame();
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    void this.pixi?.destroy();
    this.game.dispose?.();
  }
}
