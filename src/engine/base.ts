import type {
  ArcadeGame,
  GameOptions,
  GameSnapshot,
  GraphicsQuality,
  Input,
  Point,
} from '../types';
export const W = 960,
  H = 600;
export function text(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  size = 22,
  color = '#f3f3ed',
  align: CanvasTextAlign = 'center',
) {
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px "Space Grotesk", sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(label, x, y);
}
export function circle(ctx: CanvasRenderingContext2D, p: Point, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
}
export function line(ctx: CanvasRenderingContext2D, a: Point, b: Point, color: string, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}
type Particle = Point & { vx: number; vy: number; life: number; color: string };
export abstract class BaseGame implements ArcadeGame {
  snapshot: GameSnapshot = {
    score: 0,
    lives: 3,
    elapsed: 0,
    over: false,
    message: '',
    metrics: {},
  };
  particles: Particle[] = [];
  o: GameOptions;
  constructor(options: GameOptions) {
    this.o = options;
  }
  abstract update(dt: number, input: Input): void;
  abstract render(ctx: CanvasRenderingContext2D): void;
  tick(dt: number) {
    if (this.snapshot.over) return false;
    const limit = this.o.durationSeconds;
    this.snapshot.elapsed = Math.min(limit, this.snapshot.elapsed + dt);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 100 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.snapshot.elapsed >= limit) {
      this.end();
      return false;
    }
    return true;
  }
  metric(key: string, n = 1) {
    this.snapshot.metrics[key] = (this.snapshot.metrics[key] || 0) + n;
  }
  add(score: number, metric?: string) {
    this.snapshot.score += Math.round(score);
    if (metric) this.metric(metric);
    this.o.sound('hit');
  }
  hurt() {
    if (this.snapshot.over) return;
    this.snapshot.lives--;
    this.o.sound('hurt');
    if (this.snapshot.lives <= 0) this.end();
  }
  penalize(points: number, metric: string) {
    if (this.snapshot.over) return;
    this.snapshot.score = Math.max(0, this.snapshot.score - Math.max(0, Math.round(points)));
    this.metric(metric);
    this.o.sound('hurt');
  }
  end() {
    if (this.snapshot.over) return;
    this.snapshot.over = true;
    this.o.sound('win');
  }
  burst(p: Point, color: string) {
    if (this.o.reducedMotion) return;
    for (let i = 0; i < (this.o.quality === 'low' ? 5 : 16); i++)
      this.particles.push({
        ...p,
        vx: (this.o.random() - 0.5) * 280,
        vy: (this.o.random() - 0.5) * 280,
        life: 0.3 + this.o.random() * 0.4,
        color,
      });
  }
  background(ctx: CanvasRenderingContext2D) {
    const background = this.o.assets?.get('background');
    if (background) ctx.drawImage(background, 0, 0, W, H);
    else {
      ctx.fillStyle = '#111614';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = this.o.quality === 'low' ? 0 : 8;
      circle(ctx, p, Math.max(1, 4 * p.life), p.color);
    }
    ctx.restore();
  }
  protected pixiBackground(frame: import('./rendering/PixiFrameRenderer').PixiFrame) {
    frame.begin();
    frame.background();
    for (const particle of this.particles)
      frame.ellipse(
        particle.x,
        particle.y,
        Math.max(2, 8 * particle.life),
        Math.max(2, 8 * particle.life),
        particle.color,
        Math.min(1, particle.life * 2),
        'add',
      );
  }
  cursor(ctx: CanvasRenderingContext2D, p: Point, color = '#22d3ee') {
    circle(ctx, { x: p.x * W, y: p.y * H }, 9, color);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x * W, p.y * H, 19, 0, Math.PI * 2);
    ctx.stroke();
  }
  dispose() {
    this.o.assets?.release();
  }
  setQuality(quality: GraphicsQuality) {
    this.o.quality = quality;
  }
}
