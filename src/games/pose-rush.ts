import { BaseGame, circle, line, text, W } from '../engine/base';
import { poseAngles, poseSimilarity } from '../engine/math';
import { atlasSprite, vignette } from '../engine/rendering/SceneRenderer';
import type { Input } from '../types';
export const poses = [
  { name: 'Airplane', arms: [90, 90, 180, 180] },
  { name: 'Victory', arms: [140, 140, 180, 180] },
  { name: 'Left wing', arms: [90, 15, 180, 180] },
  { name: 'Right wing', arms: [15, 90, 180, 180] },
  { name: 'Goalposts', arms: [90, 90, 90, 90] },
  { name: 'Crown', arms: [160, 160, 90, 90] },
  { name: 'Low wings', arms: [45, 45, 180, 180] },
  { name: 'One cheer', arms: [150, 30, 180, 180] },
  { name: 'Other cheer', arms: [30, 150, 180, 180] },
  { name: 'Open book', arms: [45, 45, 90, 90] },
  { name: 'Left angle', arms: [90, 45, 90, 180] },
  { name: 'Right angle', arms: [45, 90, 180, 90] },
];
export function drawPose(
  ctx: CanvasRenderingContext2D,
  arms: number[],
  x: number,
  y: number,
  color: string,
  scale = 1,
) {
  circle(ctx, { x, y: y - 100 * scale }, 24 * scale, color);
  line(ctx, { x, y: y - 65 * scale }, { x, y: y + 65 * scale }, color, 8 * scale);
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const shoulder = { x: x + side * 35 * scale, y: y - 50 * scale };
    const a = (arms[i] * Math.PI) / 180;
    const elbow = {
      x: shoulder.x + side * Math.sin(a) * 65 * scale,
      y: shoulder.y + Math.cos(a) * 65 * scale,
    };
    const bend = ((180 - arms[i + 2]) * Math.PI) / 180;
    const wrist = {
      x: elbow.x + side * Math.sin(a + bend) * 65 * scale,
      y: elbow.y + Math.cos(a + bend) * 65 * scale,
    };
    line(ctx, { x, y: shoulder.y }, shoulder, color, 7 * scale);
    line(ctx, shoulder, elbow, color, 7 * scale);
    line(ctx, elbow, wrist, color, 7 * scale);
    circle(ctx, elbow, 6 * scale, 'white');
    circle(ctx, wrist, 7 * scale, color);
    line(
      ctx,
      { x, y: y + 65 * scale },
      { x: x + side * 40 * scale, y: y + 140 * scale },
      color,
      7 * scale,
    );
  }
}
export default class PoseRush extends BaseGame {
  index = 0;
  held = 0;
  prepare = 2;
  attempt = 8;
  match = 0;
  demo = [90, 90, 180, 180];
  get target() {
    const target = poses[this.index % poses.length];
    return {
      ...target,
      arms: target.arms.map((a, i) => (this.o.lowMovement && i < 2 ? Math.min(a, 90) : a)),
    };
  }
  command(name: string, value?: string) {
    const index = ['left', 'right', 'left-elbow', 'right-elbow'].indexOf(name);
    if (index >= 0) this.demo[index] = Number(value);
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    let timedOut = false;
    this.prepare -= dt;
    const angles = this.o.mode === 'demo' ? this.demo : input.pose ? poseAngles(input.pose) : null;
    this.match = angles ? poseSimilarity(angles, this.target.arms) : 0;
    const threshold = this.o.difficulty === 'easy' ? 0.7 : this.o.difficulty === 'hard' ? 0.9 : 0.8;
    if (this.prepare <= 0) {
      this.attempt -= dt;
      this.held = this.match >= threshold ? this.held + dt : 0;
      if (this.held >= 1) {
        this.add(this.match * 100, 'poses');
        this.index++;
        this.prepare = 2;
        this.attempt = 8;
        this.held = 0;
        this.burst({ x: 700, y: 300 }, '#4ade80');
      } else if (this.attempt <= 0) {
        this.penalize(10, 'missedPoses');
        this.index++;
        this.prepare = 2;
        this.attempt = 8;
        this.held = 0;
        timedOut = true;
      }
    }
    this.snapshot.target = this.target.name;
    this.snapshot.progress = this.match;
    this.snapshot.message = timedOut
      ? 'Pose timeout · 10 point penalty'
      : this.prepare > 0
        ? 'Get ready'
        : `Hold the pose · ${Math.round(this.match * 100)}% match`;
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const target = this.target;
    const atlas = this.o.assets?.get('atlas');
    text(ctx, target.name, 270, 64, 30, '#f0f3ef');
    ctx.save();
    ctx.shadowColor = '#5ad7d0';
    ctx.shadowBlur = this.o.quality === 'low' ? 0 : 18;
    atlasSprite(ctx, atlas, this.index % 12, 4, 512, 280, 300, 330, 330);
    ctx.restore();
    text(
      ctx,
      this.o.lowMovement ? 'SEATED / UPPER BODY' : 'REFERENCE POSE',
      280,
      540,
      16,
      '#a9bfbd',
    );
    const gauge = ctx.createLinearGradient(610, 0, 850, 0);
    gauge.addColorStop(0, '#2d5152');
    gauge.addColorStop(1, '#6fe1ba');
    ctx.strokeStyle = '#345052';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(720, 286, 108, -Math.PI * 0.78, Math.PI * 0.78);
    ctx.stroke();
    ctx.strokeStyle = gauge;
    ctx.beginPath();
    ctx.arc(720, 286, 108, -Math.PI * 0.78, -Math.PI * 0.78 + Math.PI * 1.56 * this.match);
    ctx.stroke();
    text(ctx, `${Math.round(this.match * 100)}%`, 720, 302, 68, '#70e1ba');
    text(
      ctx,
      this.prepare > 0 ? 'Prepare' : `Hold ${Math.min(1, this.held).toFixed(1)} / 1.0s`,
      720,
      430,
      24,
    );
    vignette(ctx, 0.28);
    text(
      ctx,
      this.o.mode === 'demo' ? 'DEMONSTRATION · NO TRACKING SCORE' : 'MATCH BOTH ARM ANGLES',
      W / 2,
      570,
      16,
      '#a6afa5',
    );
  }
}
