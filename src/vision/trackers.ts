import type { GameId, Input, Point } from '../types';
import { neutralInput } from '../types';
import {
  distance,
  Hysteresis,
  mapPoint,
  Smoother,
  ActivationGate,
  clamp,
  normalizedBox,
} from '../engine/math';
import type { VisionResult } from './models';
export class CalibrationManager {
  center: Point = { x: 0.5, y: 0.5 };
  jaw = 0;
  blink = 0;
  calibrate(p: Point, jaw = 0, blink = 0) {
    this.center = { ...p };
    this.jaw = jaw;
    this.blink = blink;
  }
}
const finite = (p: Point | undefined): p is Point =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.y);
const median = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)];
export class TrackingAdapter {
  smoother = new Smoother();
  rightSmoother = new Smoother();
  pinch = new Hysteresis(0.28, 0.4);
  mouth = new ActivationGate();
  eyes = new ActivationGate();
  nodGate = new ActivationGate();
  calibration = new CalibrationManager();
  laneReady = false;
  lastBlink = -10;
  lastTime: number | null = null;
  lastPoint: Point = { x: 0.5, y: 0.5 };
  previousWrist: Point | null = null;
  previousRight: Point | null = null;
  samples: { point: Point; jaw: number; blink: number }[] = [];
  constructor(
    public game: GameId,
    public sensitivity = 1,
    public nod = false,
  ) {}
  reset() {
    this.smoother.reset();
    this.rightSmoother.reset();
    this.pinch.active = false;
    this.mouth.reset();
    this.eyes.reset();
    this.nodGate.reset();
    this.laneReady = false;
    this.previousWrist = null;
    this.previousRight = null;
    this.lastTime = null;
  }
  calibrate() {
    if (this.samples.length) {
      const jaw = median(this.samples.map((s) => s.jaw)),
        blink = median(this.samples.map((s) => s.blink));
      if (jaw > 0.45 || blink > 0.4) return false;
      this.calibration.calibrate(
        {
          x: median(this.samples.map((s) => s.point.x)),
          y: median(this.samples.map((s) => s.point.y)),
        },
        jaw,
        blink,
      );
    }
    this.reset();
    return true;
  }
  lost() {
    this.reset();
    this.samples = [];
    return neutralInput();
  }
  adapt(frame: VisionResult, time: number, dimensions = { width: 640, height: 480 }): Input {
    if (!Number.isFinite(time) || (this.lastTime !== null && time <= this.lastTime))
      return neutralInput();
    if (this.lastTime !== null && time - this.lastTime > 0.5) this.reset();
    const dt = this.lastTime === null ? 0 : time - this.lastTime;
    this.lastTime = time;
    const input = neutralInput();
    input.sampledAt = time;
    input.eventTime = time;
    if (frame.kind === 'hand' || frame.kind === 'gesture') {
      const p = frame.result.landmarks[0];
      if (!p || ![0, 4, 8, 9].every((i) => finite(p[i]))) return this.lost();
      // Handedness probability is a left/right classification, not landmark presence.
      input.tracked = true;
      input.confidence = 1;
      input.landmarks = p.map((landmark) => mapPoint(landmark));
      input.point = this.smoother.motion(mapPoint(p[8]), time, this.sensitivity);
      const aspect = dimensions.width / dimensions.height;
      const metric = (p: Point) => ({ x: p.x * aspect, y: p.y });
      const palm = distance(metric(p[0]), metric(p[9]));
      if (palm < 0.025) return this.lost();
      const pinch = this.pinch.update(distance(metric(p[4]), metric(p[8])) / palm);
      input.down = pinch.active;
      input.action = pinch.rising;
      if (frame.kind === 'gesture') {
        const c = frame.result.gestures[0]?.[0];
        input.confidence = c?.score ?? 0;
        input.gesture =
          input.confidence >= clamp(0.7 / this.sensitivity, 0.55, 0.9) ? c?.categoryName : '';
      }
    } else if (frame.kind === 'face') {
      const p = frame.result.faceLandmarks[0];
      if (!p || !finite(p[1])) return this.lost();
      input.tracked = true;
      input.confidence = 1;
      const categories = frame.result.faceBlendshapes[0]?.categories ?? [];
      const score = (name: string) => categories.find((c) => c.categoryName === name)?.score ?? 0;
      const jaw = score('jawOpen');
      const blink = Math.min(score('eyeBlinkLeft'), score('eyeBlinkRight'));
      this.lastPoint = mapPoint(p[1]);
      input.landmarks = [1, 33, 263, 61, 291, 152]
        .filter((i) => finite(p[i]))
        .map((i) => mapPoint(p[i]));
      this.samples.push({ point: this.lastPoint, jaw, blink });
      this.samples = this.samples.slice(-12);
      input.point = this.smoother.motion(this.lastPoint, time, this.sensitivity, 0.055);
      const jawEnter = clamp(this.calibration.jaw + 0.24 / this.sensitivity, 0.15, 0.85),
        blinkEnter = clamp(this.calibration.blink + 0.55 / this.sensitivity, 0.4, 0.9);
      const mouth = this.mouth.update(jaw, time, jawEnter, jawEnter * 0.62);
      const eye = this.eyes.update(blink, time, blinkEnter, blinkEnter * 0.55, 0.025);
      const dx = input.point.x - this.calibration.center.x,
        dead = 0.08 / this.sensitivity;
      if (Math.abs(dx) < dead * 0.55) this.laneReady = true;
      if (this.laneReady && Math.abs(dx) > dead) {
        input.direction = Math.sign(dx);
        this.laneReady = false;
      }
      const nod = this.nodGate.update(
        input.point.y - this.calibration.center.y,
        time,
        0.065 / this.sensitivity,
        0.025 / this.sensitivity,
      );
      input.action =
        this.game === 'blink-battle' ? eye && time - this.lastBlink > 0.25 : this.nod ? nod : mouth;
      if (this.game === 'face-fly') input.down = this.nod ? this.nodGate.active : this.mouth.active;
      if (this.game === 'blink-battle' && input.action) this.lastBlink = time;
    } else if (frame.kind === 'pose') {
      const p = frame.result.landmarks[0];
      if (
        !p ||
        ![11, 12, 13, 14, 15, 16].every((i) => finite(p[i]) && (p[i].visibility ?? 0) >= 0.6)
      )
        return this.lost();
      input.pose = frame.result.worldLandmarks[0] ?? p;
      input.landmarks = p
        .filter((landmark) => (landmark.visibility ?? 0) >= 0.6)
        .map((landmark) => mapPoint(landmark));
      input.bodyScale = distance(p[11], p[12]);
      input.tracked = true;
      input.confidence = Math.min(...[11, 12, 13, 14, 15, 16].map((i) => p[i].visibility ?? 0));
      input.point = this.smoother.motion(mapPoint(p[15]), time, this.sensitivity);
      input.secondary = this.rightSmoother.motion(mapPoint(p[16]), time, this.sensitivity);
      if (dt > 0 && this.previousWrist && this.previousRight) {
        input.velocity = normalizedWristVelocity(
          this.previousWrist,
          input.point,
          dt,
          input.bodyScale,
        );
        input.secondaryVelocity = normalizedWristVelocity(
          this.previousRight,
          input.secondary,
          dt,
          input.bodyScale,
        );
      }
      this.previousWrist = { ...input.point };
      this.previousRight = { ...input.secondary };
    } else {
      input.objects = frame.result.detections.map((d) => ({
        label: d.categories[0]?.categoryName ?? '',
        score: d.categories[0]?.score ?? 0,
        box: d.boundingBox
          ? normalizedBox(d.boundingBox, dimensions.width, dimensions.height)
          : undefined,
      }));
      input.tracked = true;
      input.confidence = Math.max(0, ...input.objects.map((o) => o.score));
    }
    return input;
  }
}
export const normalizedWristVelocity = (
  a: Point,
  b: Point,
  seconds: number,
  shoulderWidth: number,
) => clamp(distance(a, b) / Math.max(0.01, seconds) / Math.max(0.05, shoulderWidth), 0, 20);
