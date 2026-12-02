import { BaseGame, line, text, W, H } from '../engine/base';
import { distance, clamp } from '../engine/math';
import type { Point, Input } from '../types';
type Stroke = { points: Point[]; color: string; size: number; style: string };
export const shapes: Record<string, Point[]> = {
  star: Array.from({ length: 11 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      r = i % 2 ? 75 : 170;
    return { x: W / 2 + Math.cos(a) * r, y: H / 2 + Math.sin(a) * r };
  }),
  house: [
    { x: 320, y: 430 },
    { x: 320, y: 240 },
    { x: 480, y: 110 },
    { x: 640, y: 240 },
    { x: 640, y: 430 },
    { x: 320, y: 430 },
  ],
  heart: Array.from({ length: 65 }, (_, i) => {
    const t = (i / 64) * Math.PI * 2;
    return {
      x: 480 + 10 * (16 * Math.sin(t) ** 3),
      y:
        300 - 10 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    };
  }),
  tree: [
    { x: 480, y: 110 },
    { x: 310, y: 350 },
    { x: 450, y: 350 },
    { x: 450, y: 480 },
    { x: 510, y: 480 },
    { x: 510, y: 350 },
    { x: 650, y: 350 },
    { x: 480, y: 110 },
  ],
  spaceship: [
    { x: 480, y: 100 },
    { x: 580, y: 440 },
    { x: 480, y: 380 },
    { x: 380, y: 440 },
    { x: 480, y: 100 },
  ],
};
function sample(points: Point[]) {
  const out: Point[] = [];
  for (let i = 1; i < points.length; i++) {
    const d = distance(points[i - 1], points[i]);
    const count = Math.ceil(d / 8);
    for (let n = 0; n < count; n++)
      out.push({
        x: points[i - 1].x + ((points[i].x - points[i - 1].x) * n) / count,
        y: points[i - 1].y + ((points[i].y - points[i - 1].y) * n) / count,
      });
  }
  return thin(out);
}
function thin(points: Point[], max = 1600) {
  return points.length <= max
    ? points
    : Array.from({ length: max }, (_, i) => points[Math.floor((i * points.length) / max)]);
}
function compare(a: Point[], b: Point[]) {
  if (!a.length || !b.length) return 0;
  const error = (x: Point[], y: Point[]) =>
    x.reduce((s, p) => {
      let nearest = Infinity;
      for (const q of y) nearest = Math.min(nearest, distance(p, q));
      return s + nearest;
    }, 0) / x.length;
  return Math.round(clamp(1 - (error(a, b) + error(b, a)) / 150) * 100);
}
export function drawingScore(strokes: Stroke[], target: Point[]) {
  let points: Point[] = [];
  for (const stroke of strokes) {
    const sampled = sample(stroke.points);
    if (stroke.style === 'eraser') {
      points = points.filter((p) => !sampled.some((q) => distance(p, q) <= stroke.size / 2 + 4));
    } else points = thin([...points, ...sampled]);
  }
  return compare(points, sample(target));
}
export function shapeScore(points: Point[], target: Point[]) {
  return compare(sample(points), sample(target));
}
export default class AirSketch extends BaseGame {
  strokes: Stroke[] = [];
  redo: Stroke[] = [];
  active: Stroke | null = null;
  color = '#22d3ee';
  size = 6;
  style = 'solid';
  prompt = 'star';
  lastDown = false;
  submitted = false;
  resetInput() {
    this.active = null;
    this.lastDown = false;
  }
  command(name: string, value?: string) {
    switch (name) {
      case 'color':
        this.color = value || '#22d3ee';
        break;
      case 'size':
        this.size = clamp(Number(value), 2, 30);
        break;
      case 'style':
        this.style = value || 'solid';
        break;
      case 'undo': {
        this.resetInput();
        const s = this.strokes.pop();
        if (s) this.redo.push(s);
        break;
      }
      case 'redo': {
        this.resetInput();
        const s = this.redo.pop();
        if (s) this.strokes.push(s);
        break;
      }
      case 'clear':
        this.resetInput();
        this.strokes = [];
        this.redo = [];
        break;
      case 'prompt':
        if (value && shapes[value]) this.prompt = value;
        break;
      case 'submit':
        if (!this.submitted) {
          this.submitted = true;
          const score = drawingScore(this.strokes, shapes[this.prompt]);
          this.add(score);
          this.snapshot.message = `Geometric stroke match: ${score}%`;
          this.end();
        }
        break;
    }
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt, this.o.mode === 'challenge' ? 60 : 3600)) {
      if (this.o.mode === 'challenge' && !this.submitted) this.command('submit');
      return;
    }
    if (input.down) {
      const p = { x: input.point.x * W, y: input.point.y * H };
      if (!this.lastDown) {
        this.active = { points: [p], color: this.color, size: this.size, style: this.style };
        this.strokes.push(this.active);
        this.redo = [];
      } else if (
        this.active &&
        distance(this.active.points[this.active.points.length - 1], p) > 2
      ) {
        this.active.points.push(p);
        if (this.active.points.length > 12000) this.active = null;
      }
    } else this.active = null;
    this.lastDown = input.down;
    this.snapshot.message =
      this.o.mode === 'challenge'
        ? `Trace the ${this.prompt} · geometric comparison only`
        : 'Free drawing · pinch or drag to paint';
    if (this.o.mode === 'challenge' && this.snapshot.elapsed >= 59.95) this.command('submit');
  }
  renderArtwork(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    for (const s of this.strokes) {
      ctx.shadowBlur =
        s.style === 'neon' && !this.o.reducedMotion ? (this.o.quality === 'low' ? 8 : 20) : 0;
      ctx.shadowColor = s.color;
      for (let i = 1; i < s.points.length; i++)
        line(
          ctx,
          s.points[i - 1],
          s.points[i],
          s.style === 'eraser'
            ? '#111614'
            : s.style === 'fire'
              ? `hsl(${20 + (i % 18) * 2} 96% ${52 + (i % 3) * 8}%)`
              : s.style === 'ink'
                ? `${s.color}${i % 3 === 0 ? 'b8' : 'ee'}`
                : s.style === 'rainbow'
                  ? `hsl(${(i * 5) % 360} 90% 65%)`
                  : s.color,
          s.size,
        );
    }
    ctx.shadowBlur = 0;
  }
  render(ctx: CanvasRenderingContext2D) {
    this.renderArtwork(ctx);
    if (this.o.mode === 'challenge') {
      ctx.globalAlpha = 0.3;
      ctx.setLineDash([8, 8]);
      const shape = shapes[this.prompt];
      for (let i = 1; i < shape.length; i++) line(ctx, shape[i - 1], shape[i], '#a6afa5', 3);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }
    text(ctx, this.snapshot.message, W / 2, H - 22, 15, '#a6afa5');
  }
}
