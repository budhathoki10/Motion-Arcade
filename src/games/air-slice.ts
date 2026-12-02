import { BaseGame, text, W, H } from '../engine/base';
import { progression, segmentCircle, sliceScore } from '../engine/math';
import { atlasSprite, motionStreak, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input, Point } from '../types';
import type { PixiFrame } from '../engine/rendering/PixiFrameRenderer';

type Fruit = Point & {
  vx: number;
  vy: number;
  r: number;
  bomb: boolean;
  color: string;
  kind?: number;
  rotation?: number;
  spin?: number;
};
type Half = Point & {
  vx: number;
  vy: number;
  kind: number;
  side: -1 | 1;
  rotation: number;
  spin: number;
  life: number;
};

const colors = ['#e33d32', '#f08a1d', '#4f9d3f', '#d92f3b', '#d5a33c'];

export default class AirSlice extends BaseGame {
  pixiId = 'air-slice' as const;
  fruits: Fruit[] = [];
  halves: Half[] = [];
  spawn = 0;
  previous: Point | null = null;
  trail: Point[] = [];
  resetInput() {
    this.previous = null;
    this.trail = [];
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.spawn -= dt;
    const speed = progression(this.snapshot.elapsed, this.o.difficulty);
    if (this.spawn <= 0) {
      this.spawn = 0.82 / speed;
      const batch = this.o.random() > 0.74 ? 3 : 2;
      for (let i = 0; i < batch; i++) {
        const bomb = this.o.random() < 0.12;
        const kind = bomb ? 5 : Math.floor(this.o.random() * 5);
        this.fruits.push({
          x: 155 + this.o.random() * 650,
          y: H + 55,
          vx: (this.o.random() - 0.5) * 185,
          vy: -485 - this.o.random() * 115,
          r: kind === 4 ? 34 : 38,
          bomb,
          kind,
          rotation: (this.o.random() - 0.5) * 0.5,
          spin: (this.o.random() - 0.5) * 2.2,
          color: colors[kind] ?? '#596269',
        });
      }
    }
    const point = { x: input.point.x * W, y: input.point.y * H };
    let count = 0;
    for (const f of this.fruits) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 420 * dt;
      f.rotation = (f.rotation ?? 0) + (f.spin ?? 0) * dt;
      if (input.down && this.previous && segmentCircle(this.previous, point, f, f.r)) {
        const location = { x: f.x, y: f.y };
        f.y = H + 200;
        if (f.bomb) {
          this.penalize(20, 'bombsHit');
          this.snapshot.message = 'Bomb hit · 20 point penalty';
        } else {
          count++;
          this.metric('fruits');
          this.burst(location, f.color);
          for (const side of [-1, 1] as const)
            this.halves.push({
              ...location,
              vx: f.vx + side * (70 + this.o.random() * 55),
              vy: f.vy * 0.32 - 35,
              kind: f.kind ?? 0,
              side,
              rotation: f.rotation ?? 0,
              spin: side * (2.5 + this.o.random() * 2.5),
              life: 1.25,
            });
        }
      } else if (f.y > H + 90 && !f.bomb) {
        this.penalize(5, 'missedFruits');
        this.snapshot.message = 'Missed fruit · 5 point penalty';
      }
    }
    for (const half of this.halves) {
      half.x += half.vx * dt;
      half.y += half.vy * dt;
      half.vy += 520 * dt;
      half.rotation += half.spin * dt;
      half.life -= dt;
    }
    if (count) {
      this.add(sliceScore(count));
      this.snapshot.metrics.maxCombo = Math.max(this.snapshot.metrics.maxCombo || 0, count);
      this.snapshot.message = count > 1 ? `${count} fruit combo!` : 'Clean cut';
    }
    this.fruits = this.fruits.filter((f) => f.y <= H + 90);
    this.halves = this.halves.filter((half) => half.life > 0 && half.y < H + 120);
    this.previous = input.down ? point : null;
    this.trail = input.down ? [...this.trail.slice(-13), point] : [];
  }
  private drawHalf(ctx: CanvasRenderingContext2D, half: Half) {
    const atlas = this.o.assets?.get('atlas');
    const special = half.kind === 2 ? 6 : half.kind === 1 ? 7 : -1;
    if (special >= 0) {
      atlasSprite(
        ctx,
        atlas,
        special,
        4,
        512,
        half.x,
        half.y,
        74,
        74,
        half.rotation + (half.side < 0 ? Math.PI : 0),
        Math.min(1, half.life * 2),
      );
      return;
    }
    ctx.save();
    ctx.translate(half.x, half.y);
    ctx.rotate(half.rotation);
    ctx.beginPath();
    ctx.rect(half.side < 0 ? -43 : 0, -43, 43, 86);
    ctx.clip();
    atlasSprite(ctx, atlas, half.kind, 4, 512, 0, 0, 86, 86);
    ctx.restore();
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const atlas = this.o.assets?.get('atlas');
    for (const half of this.halves) this.drawHalf(ctx, half);
    for (const f of this.fruits) {
      shadow(ctx, f.x + 10, Math.min(H - 72, f.y + 38), f.r * 2.3, 0.22);
      atlasSprite(ctx, atlas, f.kind ?? 0, 4, 512, f.x, f.y, f.r * 2.5, f.r * 2.5, f.rotation);
    }
    for (let i = 1; i < this.trail.length; i++) {
      const alpha = i / this.trail.length;
      ctx.globalAlpha = alpha;
      motionStreak(ctx, this.trail[i - 1], this.trail[i], '#bff4ff', 2 + alpha * 7);
    }
    ctx.globalAlpha = 1;
    vignette(ctx, 0.34);
    text(ctx, 'SLICE FRUIT  /  AVOID STEEL', W / 2, H - 24, 15, '#d9dedb');
  }
  renderPixi(frame: PixiFrame) {
    this.pixiBackground(frame);
    for (const half of this.halves) {
      const special = half.kind === 2 ? 6 : half.kind === 1 ? 7 : half.kind;
      const whole = special === half.kind;
      frame.sprite(
        special,
        4,
        512,
        half.x + (whole ? half.side * 20 : 0),
        half.y,
        whole ? 44 : 74,
        whole ? 86 : 74,
        {
          rotation: half.rotation + (!whole && half.side < 0 ? Math.PI : 0),
          alpha: Math.min(1, half.life * 2),
          crop: whole ? (half.side < 0 ? 'left' : 'right') : undefined,
        },
      );
    }
    for (const fruit of this.fruits) {
      frame.shadow(fruit.x + 10, Math.min(H - 72, fruit.y + 38), fruit.r * 2.3, 0.22);
      frame.sprite(fruit.kind ?? 0, 4, 512, fruit.x, fruit.y, fruit.r * 2.5, fruit.r * 2.5, {
        rotation: fruit.rotation,
      });
    }
    for (let index = 1; index < this.trail.length; index++) {
      const alpha = index / this.trail.length;
      frame.line(this.trail[index - 1], this.trail[index], '#bff4ff', 2 + alpha * 7, alpha, 'add');
    }
    frame.vignette(0.34);
    frame.label('SLICE FRUIT  /  AVOID STEEL', W / 2, H - 24, 15, '#d9dedb');
  }
}
