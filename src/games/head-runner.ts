import { BaseGame, text, W, H } from '../engine/base';
import { clamp, progression } from '../engine/math';
import { atlasSprite, atmosphere, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input } from '../types';
import type { PixiFrame } from '../engine/rendering/PixiFrameRenderer';

type Row = {
  y: number;
  safe: number;
  coin: number;
  taken: boolean;
  passed: boolean;
  type?: number;
};

export default class HeadRunner extends BaseGame {
  pixiId = 'head-runner' as const;
  lane = 1;
  lanePosition = 1;
  rows: Row[] = [];
  spawn = 1.2;
  shield = 0;
  distance = 0;
  lastSafe = 1;
  rowCount = 0;
  steer = 0;
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    if (input.direction) this.lane = Math.max(0, Math.min(2, this.lane + input.direction));
    this.lanePosition += (this.lane - this.lanePosition) * Math.min(1, dt * 9);
    this.steer += (this.lane - this.lanePosition - this.steer) * Math.min(1, dt * 8);
    const speed = 170 * progression(this.snapshot.elapsed, this.o.difficulty);
    this.distance += (speed * dt) / 20;
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn = Math.max(1.2, 1.9 / progression(this.snapshot.elapsed, this.o.difficulty));
      const safe = Math.max(0, Math.min(2, this.lastSafe + (this.o.random() < 0.5 ? -1 : 1)));
      this.lastSafe = safe;
      this.rowCount++;
      this.rows.push({
        y: -20,
        safe,
        coin: this.rowCount % 6 === 0 ? 2 : 1,
        taken: false,
        passed: false,
        type: 1 + Math.floor(this.o.random() * 7),
      });
    }
    for (const r of this.rows) {
      r.y += speed * dt;
      if (r.y >= H - 110 && !r.passed) {
        r.passed = true;
        if (this.lane !== r.safe) {
          if (this.shield) this.shield--;
          else this.penalize(15, 'collisions');
        } else {
          r.taken = true;
          this.add(10, 'coins');
          if (r.coin === 2) {
            this.shield = 1;
            this.snapshot.message = 'Shield collected';
          }
        }
      }
    }
    this.rows = this.rows.filter((r) => r.y < H + 50);
    this.snapshot.score = Math.max(
      0,
      Math.floor(this.distance) +
        (this.snapshot.metrics.coins || 0) * 10 -
        (this.snapshot.metrics.collisions || 0) * 15,
    );
    this.snapshot.message = `${Math.floor(this.distance)} m · Shield ${this.shield}`;
  }
  private projection(y: number, lane: number) {
    const t = clamp((y + 20) / (H + 70));
    const depth = t ** 1.72;
    const curve = Math.sin(this.snapshot.elapsed * 0.12) * 38 * depth;
    const roadHalf = 36 + depth * 392;
    return {
      x: W / 2 + curve + (lane - 1) * roadHalf * 0.58,
      y: 188 + depth * 390,
      scale: 0.18 + depth * 0.92,
    };
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const horizon = 188;
    const bend = Math.sin(this.snapshot.elapsed * 0.12) * 38;
    const road = ctx.createLinearGradient(0, horizon, 0, H);
    road.addColorStop(0, '#3a3d3c');
    road.addColorStop(0.5, '#202424');
    road.addColorStop(1, '#101313');
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 42, horizon);
    ctx.quadraticCurveTo(W / 2 + bend, H * 0.62, 35, H);
    ctx.lineTo(W - 35, H);
    ctx.quadraticCurveTo(W / 2 + bend, H * 0.62, W / 2 + 42, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ddd8c8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 42, horizon);
    ctx.quadraticCurveTo(W / 2 + bend, H * 0.62, 35, H);
    ctx.moveTo(W / 2 + 42, horizon);
    ctx.quadraticCurveTo(W / 2 + bend, H * 0.62, W - 35, H);
    ctx.stroke();
    for (let d = 0.08; d < 1; d += 0.105) {
      const y = -20 + d * (H + 70);
      for (const lane of [0.5, 1.5]) {
        const a = this.projection(y, lane);
        const b = this.projection(y + 22 + d * 50, lane);
        ctx.strokeStyle = 'rgba(245,240,220,.82)';
        ctx.lineWidth = 1 + d * 7;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    const atlas = this.o.assets?.get('atlas');
    for (const r of [...this.rows].sort((a, b) => a.y - b.y)) {
      for (let lane = 0; lane < 3; lane++) {
        const p = this.projection(r.y, lane);
        if (lane !== r.safe) {
          shadow(ctx, p.x, p.y + 26 * p.scale, 100 * p.scale, 0.42);
          atlasSprite(ctx, atlas, r.type ?? 1, 4, 512, p.x, p.y, 115 * p.scale, 92 * p.scale);
        } else if (!r.taken) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(p.scale, p.scale * 0.7);
          ctx.fillStyle = r.coin === 2 ? '#72eaff' : '#eec05f';
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.ellipse(0, 0, 16, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    const player = this.projection(H - 95, this.lanePosition);
    shadow(ctx, player.x, H - 48, 155, 0.58);
    atlasSprite(ctx, atlas, 0, 4, 512, player.x, H - 88, 164, 132, this.steer * -0.34);
    if (this.shield) {
      ctx.strokeStyle = '#6fe7ff';
      ctx.shadowColor = '#6fe7ff';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(player.x, H - 88, 91, 68, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    atmosphere(ctx, '189,211,218', 0.1);
    vignette(ctx, 0.42);
    text(ctx, `${Math.floor(this.distance)} m`, 28, 38, 22, '#f4f1e8', 'left');
    text(ctx, `SHIELD ${this.shield}`, W - 28, 38, 15, '#a9dbe6', 'right');
  }
  renderPixi(frame: PixiFrame) {
    this.pixiBackground(frame);
    const horizon = 188;
    const bend = Math.sin(this.snapshot.elapsed * 0.12) * 38;
    const curve = (fromX: number, controlX: number, toX: number) =>
      Array.from({ length: 18 }, (_, index) => {
        const t = index / 17;
        const inverse = 1 - t;
        return {
          x: inverse * inverse * fromX + 2 * inverse * t * controlX + t * t * toX,
          y: inverse * inverse * horizon + 2 * inverse * t * (H * 0.62) + t * t * H,
        };
      });
    const left = curve(W / 2 - 42, W / 2 + bend, 35);
    const right = curve(W / 2 + 42, W / 2 + bend, W - 35);
    frame.poly([...left, ...right.reverse()], '#171b1b', 1, 'back');
    for (let index = 1; index < left.length; index++) {
      frame.line(left[index - 1], left[index], '#ddd8c8', 5, 1, 'back');
      frame.line(
        right[right.length - index],
        right[right.length - index - 1],
        '#ddd8c8',
        5,
        1,
        'back',
      );
    }
    for (let depth = 0.08; depth < 1; depth += 0.105) {
      const y = -20 + depth * (H + 70);
      for (const lane of [0.5, 1.5]) {
        const a = this.projection(y, lane);
        const b = this.projection(y + 22 + depth * 50, lane);
        frame.line(a, b, '#f5f0dc', 1 + depth * 7, 0.82, 'back');
      }
    }
    for (const row of [...this.rows].sort((a, b) => a.y - b.y)) {
      for (let lane = 0; lane < 3; lane++) {
        const point = this.projection(row.y, lane);
        if (lane !== row.safe) {
          frame.shadow(point.x, point.y + 26 * point.scale, 100 * point.scale, 0.42);
          frame.sprite(
            row.type ?? 1,
            4,
            512,
            point.x,
            point.y,
            115 * point.scale,
            92 * point.scale,
          );
        } else if (!row.taken) {
          frame.ellipse(
            point.x,
            point.y,
            32 * point.scale,
            40 * point.scale,
            row.coin === 2 ? '#72eaff' : '#eec05f',
            0.95,
            'add',
          );
        }
      }
    }
    const player = this.projection(H - 95, this.lanePosition);
    frame.shadow(player.x, H - 48, 155, 0.58);
    frame.sprite(0, 4, 512, player.x, H - 88, 164, 132, { rotation: this.steer * -0.34 });
    if (this.shield) frame.ellipse(player.x, H - 88, 182, 136, '#6fe7ff', 0.18, 'add');
    frame.rect(0, horizon, W, 100, '#bdd3da', 0.04, 'front');
    frame.vignette(0.42);
    frame.label(`${Math.floor(this.distance)} m`, 28, 38, 22, '#f4f1e8', 'left');
    frame.label(`SHIELD ${this.shield}`, W - 28, 38, 15, '#a9dbe6', 'right');
  }
}
