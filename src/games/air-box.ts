import { BaseGame, text, W, H } from '../engine/base';
import { distance, progression, segmentCircle } from '../engine/math';
import { normalizedWristVelocity } from '../vision/trackers';
import { atlasSprite, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input, Point } from '../types';
import type { PixiFrame } from '../engine/rendering/PixiFrameRenderer';
export default class AirBox extends BaseGame {
  pixiId = 'air-box' as const;
  targets: { x: number; y: number; ttl: number; gold: boolean }[] = [];
  spawn = 0;
  streak = 0;
  last: Point | null = null;
  lastRight: Point | null = null;
  hands: Point[] = [];
  impacts: { x: number; y: number; life: number; gold: boolean }[] = [];
  resetInput() {
    this.last = null;
    this.lastRight = null;
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn = 1 / progression(this.snapshot.elapsed, this.o.difficulty);
      this.targets.push({
        x: 160 + this.o.random() * 640,
        y: (this.o.lowMovement ? 230 : 120) + this.o.random() * (this.o.lowMovement ? 160 : 330),
        ttl: 2.5,
        gold: this.o.random() < 0.25,
      });
    }
    const positions = [input.point, ...(input.secondary ? [input.secondary] : [])];
    this.hands = positions;
    const shoulder =
      input.bodyScale ?? (input.pose ? distance(input.pose[11], input.pose[12]) : 0.3);
    for (const t of this.targets) {
      t.ttl -= dt;
      const hit = positions.some((p, i) => {
        const old = i ? this.lastRight : this.last;
        const velocity = i ? input.secondaryVelocity : input.velocity;
        const moving =
          (velocity ?? (old ? normalizedWristVelocity(old, p, dt, shoulder) : 0)) >
          (this.o.lowMovement ? 0.15 : 0.45);
        const point = { x: p.x * W, y: p.y * H };
        const crosses = old
          ? segmentCircle({ x: old.x * W, y: old.y * H }, point, t, 48)
          : distance(point, t) < 48;
        return crosses && (input.down || moving);
      });
      if (hit && t.ttl > 0) {
        this.streak++;
        this.add((t.gold ? 20 : 10) + Math.min(this.streak, 10), 'targets');
        this.burst(t, t.gold ? '#facc15' : '#fb923c');
        this.impacts.push({ x: t.x, y: t.y, life: 0.28, gold: t.gold });
        t.ttl = -1;
      } else if (t.ttl <= 0) {
        this.streak = 0;
        this.penalize(5, 'missedTargets');
      }
    }
    this.targets = this.targets.filter((t) => t.ttl > 0);
    for (const impact of this.impacts) impact.life -= dt;
    this.impacts = this.impacts.filter((impact) => impact.life > 0);
    this.last = { ...input.point };
    this.lastRight = input.secondary ? { ...input.secondary } : null;
    const hits = this.snapshot.metrics.targets || 0,
      misses = this.snapshot.metrics.missedTargets || 0;
    this.snapshot.message = `Streak ${this.streak} · ${Math.round((hits / (hits + misses || 1)) * 100)}% accuracy · Gentle reaches only`;
  }
  end() {
    if (this.snapshot.over) return;
    const hits = this.snapshot.metrics.targets || 0,
      misses = this.snapshot.metrics.missedTargets || 0;
    const bonus = Math.round((hits / (hits + misses || 1)) * 50);
    this.snapshot.score += bonus;
    this.snapshot.metrics.accuracyBonus = bonus;
    super.end();
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const atlas = this.o.assets?.get('atlas');
    for (const t of this.targets) {
      const pulse = 1 + Math.sin(this.snapshot.elapsed * 8) * 0.035;
      shadow(ctx, t.x, t.y + 42, 100, 0.38);
      atlasSprite(ctx, atlas, t.gold ? 3 : 2, 4, 512, t.x, t.y, 108 * pulse, 108 * pulse);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 49, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * t.ttl) / 2.5);
      ctx.stroke();
    }
    for (const impact of this.impacts)
      atlasSprite(
        ctx,
        atlas,
        impact.gold ? 7 : 6,
        4,
        512,
        impact.x,
        impact.y,
        130 * (1 - impact.life + 0.28),
        130 * (1 - impact.life + 0.28),
        0,
        impact.life / 0.28,
      );
    this.hands.forEach((p, i) => {
      const x = p.x * W,
        y = p.y * H;
      shadow(ctx, x, y + 36, 90, 0.34);
      atlasSprite(ctx, atlas, i, 4, 512, x, y, 105, 105, i ? -0.18 : 0.18);
    });
    vignette(ctx, 0.38);
    text(ctx, this.snapshot.message, W / 2, 35, 19, '#ece9df');
  }
  renderPixi(frame: PixiFrame) {
    this.pixiBackground(frame);
    for (const target of this.targets) {
      const pulse = 1 + Math.sin(this.snapshot.elapsed * 8) * 0.035;
      frame.shadow(target.x, target.y + 42, 100, 0.38);
      frame.sprite(target.gold ? 3 : 2, 4, 512, target.x, target.y, 108 * pulse, 108 * pulse);
      frame.arc(
        target.x,
        target.y,
        49,
        -Math.PI / 2,
        -Math.PI / 2 + (Math.PI * 2 * target.ttl) / 2.5,
        '#ffffff',
        3,
      );
    }
    for (const impact of this.impacts)
      frame.sprite(
        impact.gold ? 7 : 6,
        4,
        512,
        impact.x,
        impact.y,
        130 * (1 - impact.life + 0.28),
        130 * (1 - impact.life + 0.28),
        { alpha: impact.life / 0.28, blend: 'add' },
      );
    this.hands.forEach((point, index) => {
      const x = point.x * W;
      const y = point.y * H;
      frame.shadow(x, y + 36, 90, 0.34);
      frame.sprite(index, 4, 512, x, y, 105, 105, { rotation: index ? -0.18 : 0.18 });
    });
    frame.vignette(0.38);
    frame.label(this.snapshot.message, W / 2, 35, 19, '#ece9df');
  }
}
