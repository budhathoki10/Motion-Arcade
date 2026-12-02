import { BaseGame, text, W, H } from '../engine/base';
import { factor, progression } from '../engine/math';
import { atlasSprite, atmosphere, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input } from '../types';
import type { PixiFrame } from '../engine/rendering/PixiFrameRenderer';
export default class FaceFly extends BaseGame {
  pixiId = 'face-fly' as const;
  y = H / 2;
  vy = 0;
  gates: { x: number; gap: number; passed: boolean }[] = [];
  spawn = 0.8;
  recovery = 0;
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.recovery -= dt;
    const targetVelocity = input.down ? -185 : 185;
    this.vy += (targetVelocity - this.vy) * Math.min(1, dt * 5.5);
    this.y += this.vy * dt;
    this.spawn -= dt;
    const speed = 180 * progression(this.snapshot.elapsed, this.o.difficulty);
    if (this.spawn <= 0) {
      this.spawn = 1.8;
      this.gates.push({ x: W + 70, gap: 160 + this.o.random() * 280, passed: false });
    }
    const gap = 180 / factor(this.o.difficulty);
    for (const g of this.gates) {
      g.x -= speed * dt;
      if (
        this.recovery <= 0 &&
        Math.abs(g.x - 220) < 48 &&
        (this.y < g.gap - gap / 2 + 16 || this.y > g.gap + gap / 2 - 16)
      ) {
        this.penalize(10, 'collisions');
        this.recovery = 0.9;
        this.y = g.gap;
        this.vy = 0;
        this.snapshot.message = 'Cliff contact · keep flying';
      }
      if (g.x < 220 && !g.passed) {
        g.passed = true;
        this.add(10, 'gates');
      }
    }
    this.gates = this.gates.filter((g) => g.x > -80);
    if (this.y < 32 || this.y > H - 32) {
      if (this.recovery <= 0) this.penalize(5, 'boundaryContacts');
      this.recovery = Math.max(this.recovery, 0.5);
      this.y = Math.max(32, Math.min(H - 32, this.y));
      this.vy *= -0.25;
    }
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const gap = 180 / factor(this.o.difficulty);
    const atlas = this.o.assets?.get('atlas');
    const cloudOffset = (this.snapshot.elapsed * 24) % (W + 240);
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#f3f5ed';
    for (let i = 0; i < 4; i++) {
      const x = ((i * 290 - cloudOffset + W + 240) % (W + 240)) - 120;
      ctx.beginPath();
      ctx.ellipse(x, 90 + (i % 2) * 82, 120, 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    for (const g of this.gates) {
      const topHeight = Math.max(90, g.gap - gap / 2);
      const bottomY = g.gap + gap / 2;
      atlasSprite(ctx, atlas, 5, 4, 512, g.x, topHeight * 0.45, 122, topHeight * 0.95, Math.PI);
      atlasSprite(ctx, atlas, 4, 4, 512, g.x, bottomY + (H - bottomY) * 0.48, 126, H - bottomY);
    }
    const frame = Math.floor(this.snapshot.elapsed * 8) % 4;
    shadow(ctx, 220, this.y + 34, 120, 0.2);
    atlasSprite(
      ctx,
      atlas,
      frame,
      4,
      512,
      220,
      this.y,
      160,
      105,
      Math.max(-0.24, Math.min(0.24, this.vy / 900)),
    );
    atmosphere(ctx, '224,235,230', 0.14);
    vignette(ctx, 0.28);
    text(ctx, 'MOUTH OPEN  /  RISE     MOUTH CLOSED  /  DESCEND', W / 2, H - 25, 15, '#eef1e8');
  }
  renderPixi(frame: PixiFrame) {
    this.pixiBackground(frame);
    const gap = 180 / factor(this.o.difficulty);
    const cloudOffset = (this.snapshot.elapsed * 24) % (W + 240);
    for (let index = 0; index < 4; index++) {
      const x = ((index * 290 - cloudOffset + W + 240) % (W + 240)) - 120;
      frame.ellipse(x, 90 + (index % 2) * 82, 240, 48, '#f3f5ed', 0.22, 'back');
    }
    for (const gate of this.gates) {
      const topHeight = Math.max(90, gate.gap - gap / 2);
      const bottomY = gate.gap + gap / 2;
      frame.sprite(5, 4, 512, gate.x, topHeight * 0.45, 122, topHeight * 0.95, {
        rotation: Math.PI,
      });
      frame.sprite(4, 4, 512, gate.x, bottomY + (H - bottomY) * 0.48, 126, H - bottomY);
    }
    const animationFrame = Math.floor(this.snapshot.elapsed * 8) % 4;
    frame.shadow(220, this.y + 34, 120, 0.2);
    frame.sprite(animationFrame, 4, 512, 220, this.y, 160, 105, {
      rotation: Math.max(-0.24, Math.min(0.24, this.vy / 900)),
    });
    frame.rect(0, 0, W, H * 0.32, '#e0ebe6', 0.06, 'front');
    frame.vignette(0.28);
    frame.label('MOUTH OPEN  /  RISE     MOUTH CLOSED  /  DESCEND', W / 2, H - 25, 15, '#eef1e8');
  }
}
