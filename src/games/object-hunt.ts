import { BaseGame, text, W, H } from '../engine/base';
import { StableSignal } from '../engine/math';
import { atlasSprite, vignette } from '../engine/rendering/SceneRenderer';
import type { Input } from '../types';
// Verified COCO labels from the EfficientDet Lite0 metadata bundled in the downloaded model.
export const huntObjects = ['bottle', 'cup', 'book', 'chair', 'cell phone'];
export default class ObjectHunt extends BaseGame {
  target = huntObjects[Math.floor(this.o.random() * huntObjects.length)];
  stable = new StableSignal();
  remaining = 20;
  found: string[] = [];
  confidence = 0;
  skip = false;
  command(name: string) {
    if (name === 'skip') this.skip = true;
  }
  next() {
    const other = huntObjects.filter((x) => x !== this.target);
    this.target = other[Math.floor(this.o.random() * other.length)];
    this.remaining = this.o.difficulty === 'easy' ? 30 : this.o.difficulty === 'hard' ? 12 : 20;
    this.stable.reset();
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.remaining -= dt;
    if (this.skip) {
      this.skip = false;
      this.next();
    }
    const match = input.objects?.find((o) => o.label === this.target && o.score >= 0.6);
    this.confidence = match?.score ?? 0;
    if (this.stable.update(match ? this.target : '', this.snapshot.elapsed, 0.7)) {
      this.found.push(this.target);
      this.add(50 + this.remaining * 5, 'objects');
      this.snapshot.message = `Found ${this.target}!`;
      this.next();
    } else if (this.remaining <= 0) {
      this.penalize(10, 'missedObjects');
      this.snapshot.message = `Time up for ${this.target} · 10 point penalty`;
      this.next();
    }
    this.snapshot.target = this.target;
    this.snapshot.progress = this.confidence;
  }
  render(ctx: CanvasRenderingContext2D) {
    const video = this.o.video;
    if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(video, 0, 0, W, H);
      ctx.restore();
      ctx.fillStyle = 'rgba(4, 17, 16, .36)';
      ctx.fillRect(0, 0, W, H);
    } else {
      this.background(ctx);
    }
    const atlas = this.o.assets?.get('atlas');
    const targetIndex: Record<string, number> = {
      bottle: 0,
      cup: 1,
      book: 2,
      chair: 3,
      'cell phone': 4,
    };
    const scan = (this.snapshot.elapsed * 150) % 420;
    ctx.fillStyle = 'rgba(45,212,191,.055)';
    ctx.fillRect(110, 92, 740, 420);
    ctx.strokeStyle = 'rgba(95,235,215,.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(110, 92, 740, 420);
    ctx.fillStyle = 'rgba(80,245,220,.15)';
    ctx.fillRect(112, 92 + scan, 736, 3);
    text(ctx, 'CAMERA SCAN TARGET', W / 2, 70, 17, '#9db8b3');
    atlasSprite(ctx, atlas, targetIndex[this.target] ?? 0, 4, 512, W / 2, 255, 240, 240);
    text(ctx, this.target.toUpperCase(), W / 2, 402, 38, '#76ead7');
    text(ctx, `${Math.ceil(this.remaining)} seconds`, W / 2, 446, 24, '#eef5f2');
    text(
      ctx,
      `${Math.round(this.confidence * 100)}% detection confidence`,
      W / 2,
      480,
      18,
      '#a6afa5',
    );
    vignette(ctx, 0.24);
    text(
      ctx,
      `Found: ${this.found.slice(-5).join(', ') || 'Nothing yet'}`,
      W / 2,
      H - 25,
      18,
      '#2dd4bf',
    );
  }
}
