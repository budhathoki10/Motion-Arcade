import type { Point, Difficulty } from '../types';
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function segmentCircle(a: Point, b: Point, c: Point, r: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = clamp(((c.x - a.x) * dx + (c.y - a.y) * dy) / (dx * dx + dy * dy || 1));
  return distance({ x: a.x + dx * t, y: a.y + dy * t }, c) <= r;
}
export const circles = (a: Point, ar: number, b: Point, br: number) => distance(a, b) <= ar + br;
export const factor = (d: Difficulty) => (d === 'easy' ? 0.8 : d === 'hard' ? 1.3 : 1);
export const progression = (seconds: number, d: Difficulty) =>
  factor(d) * (1 + Math.min(seconds / 90, 1.5));
export const sliceScore = (count: number) => count * 10 + Math.max(0, count - 1) * 5;
export function angle(a: Point, b: Point, c: Point) {
  const u = { x: a.x - b.x, y: a.y - b.y },
    v = { x: c.x - b.x, y: c.y - b.y };
  return (
    (Math.acos(
      clamp((u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y) || 1), -1, 1),
    ) *
      180) /
    Math.PI
  );
}
export function poseAngles(p: Point[]) {
  if ([11, 12, 13, 14, 15, 16].some((i) => !p[i] || (p[i].visibility ?? 1) < 0.5)) return null;
  const down = (shoulder: Point, hip: Point | undefined) =>
    hip && (hip.visibility ?? 0) >= 0.5 ? hip : { x: shoulder.x, y: shoulder.y + 1 };
  return [
    angle(down(p[11], p[23]), p[11], p[13]),
    angle(down(p[12], p[24]), p[12], p[14]),
    angle(p[11], p[13], p[15]),
    angle(p[12], p[14], p[16]),
  ];
}
export const poseSimilarity = (actual: number[], target: number[]) =>
  clamp(1 - actual.reduce((s, v, i) => s + Math.abs(v - target[i]), 0) / (target.length * 90));
export const mapPoint = (p: Point, mirror = true): Point => ({
  x: clamp(mirror ? 1 - p.x : p.x),
  y: clamp(p.y),
});
export class Smoother {
  value: Point | null = null;
  time: number | null = null;
  timed(p: Point, time: number, tau = 0.045) {
    const dt = this.time === null ? 1 : clamp(time - this.time, 0, 0.25);
    this.time = time;
    return this.update(p, 1 - Math.exp(-dt / tau));
  }
  // Preserve small-motion stability while catching up quickly to deliberate swipes.
  motion(p: Point, time: number, sensitivity = 1, restingTau = 0.045) {
    const dt = this.time === null ? 0 : time - this.time;
    const speed = this.value && dt > 0 ? distance(this.value, p) / dt : 0;
    const tau = (restingTau + (0.008 - restingTau) * clamp((speed - 0.3) / 2.7)) / sensitivity;
    return this.timed(p, time, tau);
  }
  update(p: Point, alpha = 0.35) {
    this.value = this.value
      ? {
          x: this.value.x + alpha * (p.x - this.value.x),
          y: this.value.y + alpha * (p.y - this.value.y),
        }
      : { ...p };
    return this.value;
  }
  reset() {
    this.value = null;
    this.time = null;
  }
}
export class ActivationGate {
  active = false;
  armed = false;
  since: number | null = null;
  update(value: number, time: number, enter: number, exit: number, hold = 0.05) {
    if (value <= exit) {
      this.active = false;
      this.armed = true;
      this.since = null;
      return false;
    }
    if (!this.armed || this.active || value < enter) {
      this.since = null;
      return false;
    }
    this.since ??= time;
    if (time - this.since + 1e-9 < hold) return false;
    this.active = true;
    this.armed = false;
    this.since = null;
    return true;
  }
  reset() {
    this.active = false;
    this.armed = false;
    this.since = null;
  }
}
export function normalizedBox(
  box: { originX: number; originY: number; width: number; height: number },
  width: number,
  height: number,
) {
  return {
    originX: clamp(1 - (box.originX + box.width) / width),
    originY: clamp(box.originY / height),
    width: clamp(box.width / width),
    height: clamp(box.height / height),
  };
}
export function inferenceInterval(cost: number, previous = 33, minimum = 33) {
  return clamp(previous * 0.7 + Math.max(minimum, cost * 1.15) * 0.3, minimum, 150);
}
export class Hysteresis {
  active = false;
  constructor(
    public enter: number,
    public exit: number,
  ) {}
  update(n: number) {
    const old = this.active;
    this.active = this.active ? n < this.exit : n < this.enter;
    return { active: this.active, rising: !old && this.active };
  }
}
export class StableSignal {
  value = '';
  since = 0;
  accepted = false;
  update(value: string, time: number, hold = 0.5) {
    if (value !== this.value) {
      this.value = value;
      this.since = time;
      this.accepted = false;
    }
    if (value && !this.accepted && time - this.since >= hold) {
      this.accepted = true;
      return value;
    }
    return null;
  }
  reset() {
    this.value = '';
    this.accepted = false;
  }
}
export const gameDelta = (now: number, previous: number) => clamp((now - previous) / 1000, 0, 0.05);
