import { describe, it, expect } from 'vitest';
import { TrackingAdapter } from '../vision/trackers';
import {
  ActivationGate,
  Smoother,
  normalizedBox,
  inferenceInterval,
  poseAngles,
} from '../engine/math';
import type { VisionResult } from '../vision/models';
const point = (x = 0.5, y = 0.5) => ({ x, y, z: 0, visibility: 1 });
function face(jaw = 0, left = 0, right = left, x = 0.5, y = 0.5): VisionResult {
  return {
    kind: 'face',
    result: {
      faceLandmarks: [Array.from({ length: 478 }, () => point(x, y))],
      faceBlendshapes: [
        {
          headIndex: 0,
          headName: '',
          categories: [
            ['jawOpen', jaw],
            ['eyeBlinkLeft', left],
            ['eyeBlinkRight', right],
          ].map(([categoryName, score], index) => ({
            categoryName: String(categoryName),
            score: Number(score),
            index,
            displayName: '',
          })),
        },
      ],
      facialTransformationMatrixes: [],
    },
  };
}
function hand(): Extract<VisionResult, { kind: 'hand' }> {
  const p = Array.from({ length: 21 }, () => point());
  p[0] = point(0.5, 0.8);
  p[9] = point(0.5, 0.5);
  p[8] = point(0.5, 0.4);
  p[4] = point(0.54, 0.4);
  return {
    kind: 'hand',
    result: {
      landmarks: [p],
      worldLandmarks: [p],
      handedness: [[{ categoryName: 'Right', displayName: '', score: 0.51, index: 0 }]],
      handednesses: [],
    },
  };
}
describe('tracking audit regressions', () => {
  it.each(['air-slice', 'air-sketch', 'finger-shot', 'gesture-battle'] as const)(
    'follows sudden %s swipes and reversals without the fixed smoothing lag',
    (game) => {
      const a = new TrackingAdapter(game);
      const fixed = new Smoother();
      const f = hand();
      a.adapt(f, 0);
      fixed.timed({ x: 0.5, y: 0.4 }, 0);
      f.result.landmarks[0][8] = point(0.1, 0.4);
      const swipe = a.adapt(f, 1 / 60);
      expect(swipe.tracked).toBe(true);
      expect(swipe.point.x).toBeGreaterThan(0.84);
      expect(swipe.point.x).toBeGreaterThan(fixed.timed({ x: 0.9, y: 0.4 }, 1 / 60).x);
      f.result.landmarks[0][8] = point(0.9, 0.4);
      expect(a.adapt(f, 2 / 60).point.x).toBeLessThan(0.21);
      a.lost();
      expect(a.adapt(f, 3 / 60).point.x).toBeCloseTo(0.1);
    },
  );
  it.each(['face-fly', 'head-runner', 'blink-battle'] as const)(
    '%s follows quick head movement without losing neutral action gates',
    (game) => {
      const a = new TrackingAdapter(game);
      a.adapt(face(), 0);
      const moved = a.adapt(face(0, 0, 0, 0.1), 1 / 60);
      expect(moved.point.x).toBeGreaterThan(0.84);
      expect(moved.action).toBe(false);
      a.lost();
      expect(a.adapt(face(0.9), 2 / 60).action).toBe(false);
    },
  );
  it('keeps tiny motion filtered and allows faster inference only when affordable', () => {
    const s = new Smoother();
    s.motion({ x: 0.5, y: 0.5 }, 0);
    expect(s.motion({ x: 0.501, y: 0.5 }, 1 / 60).x).toBeLessThan(0.5005);
    expect(inferenceInterval(1, 16, 16)).toBe(16);
    expect(inferenceInterval(60, 16, 16)).toBeGreaterThan(16);
  });
  it('drops repeated or out-of-order samples rather than reactivating controls', () => {
    const a = new TrackingAdapter('face-fly');
    a.adapt(face(), 1);
    expect(a.adapt(face(0.9), 1).tracked).toBe(false);
    expect(a.adapt(face(0.9), 0.8).tracked).toBe(false);
  });
  it('requires neutral input and sustained activation; jitter near enter does not retrigger', () => {
    const g = new ActivationGate();
    expect(g.update(0.9, 0, 0.6, 0.3)).toBe(false);
    g.update(0.1, 0.1, 0.6, 0.3);
    expect(g.update(0.7, 0.2, 0.6, 0.3)).toBe(false);
    expect(g.update(0.7, 0.26, 0.6, 0.3)).toBe(true);
    expect(g.update(0.5, 0.3, 0.6, 0.3)).toBe(false);
    expect(g.update(0.7, 0.4, 0.6, 0.3)).toBe(false);
    g.update(0.1, 0.5, 0.6, 0.3);
    g.update(0.7, 0.6, 0.6, 0.3);
    expect(g.update(0.7, 0.66, 0.6, 0.3)).toBe(true);
  });
  it('smooths consistently across inference frame rates', () => {
    const sample = (hz: number) => {
      const s = new Smoother();
      s.timed({ x: 0, y: 0 }, 0);
      for (let i = 1; i <= hz; i++) s.timed({ x: 1, y: 1 }, i / hz, 0.2);
      return s.value!.x;
    };
    expect(sample(15)).toBeCloseTo(sample(30), 8);
  });
  it('does not classify a wink or a one-frame eye glitch as a blink', () => {
    const a = new TrackingAdapter('blink-battle');
    a.adapt(face(), 0);
    a.adapt(face(0, 0.95, 0.05), 0.1);
    expect(a.adapt(face(0, 0.95, 0.05), 0.2).action).toBe(false);
    a.adapt(face(0, 0.9), 0.3);
    expect(a.adapt(face(), 0.32).action).toBe(false);
    a.adapt(face(0, 0.9), 0.4);
    expect(a.adapt(face(0, 0.9), 0.44).action).toBe(true);
    expect(a.adapt(face(0, 0.9), 0.48).action).toBe(false);
  });
  it('does not flap on reacquisition while a mouth is already open', () => {
    const a = new TrackingAdapter('face-fly');
    a.adapt(face(), 0);
    a.adapt(face(0.8), 0.1);
    const opened = a.adapt(face(0.8), 0.17);
    expect(opened.action).toBe(true);
    expect(opened.down).toBe(true);
    a.adapt(
      {
        kind: 'face',
        result: { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] },
      },
      0.2,
    );
    expect(a.adapt(face(0.8), 0.3).action).toBe(false);
    const reacquired = a.adapt(face(0.8), 0.4);
    expect(reacquired.action).toBe(false);
    expect(reacquired.down).toBe(false);
    a.adapt(face(), 0.5);
    a.adapt(face(0.8), 0.6);
    const reopened = a.adapt(face(0.8), 0.67);
    expect(reopened.action).toBe(true);
    expect(reopened.down).toBe(true);
  });
  it('calibrates medians rather than a final jittered frame and rejects closed-eye calibration', () => {
    const a = new TrackingAdapter('head-runner');
    for (let n = 0; n < 8; n++) a.adapt(face(0, 0, 0, 0.4), n * 0.04);
    a.adapt(face(0, 0, 0, 0.9), 0.33);
    expect(a.calibrate()).toBe(true);
    expect(a.calibration.center.x).toBeCloseTo(0.6);
    const b = new TrackingAdapter('blink-battle');
    b.adapt(face(0, 0.9), 0);
    expect(b.calibrate()).toBe(false);
  });
  it('requires head neutral position before a lane change and rearms once per return', () => {
    const a = new TrackingAdapter('head-runner');
    a.adapt(face(0, 0, 0, 0.3), 0);
    expect(a.adapt(face(0, 0, 0, 0.3), 0.1).direction).toBe(0);
    a.adapt(face(), 0.2);
    a.adapt(face(), 0.3);
    a.adapt(face(), 0.4);
    const events = [0.5, 0.6, 0.7].map((t) => a.adapt(face(0, 0, 0, 0.3), t).direction);
    expect(events.filter(Boolean)).toEqual([1]);
  });
  it('accounts for camera aspect ratio in hand distances and ignores handedness ambiguity', () => {
    const f = hand();
    const a = new TrackingAdapter('finger-shot');
    expect(a.adapt(f, 0, { width: 640, height: 480 }).tracked).toBe(true);
    f.result.landmarks[0][4] = point(0.55, 0.4);
    expect(new TrackingAdapter('finger-shot').adapt(f, 0, { width: 1920, height: 1080 }).down).toBe(
      false,
    );
    f.result.landmarks[0][4] = point(0.51, 0.4);
    expect(a.adapt(f, 0.1).down).toBe(true);
  });
  it('rejects invalid or degenerate hand coordinates before they reach a canvas', () => {
    const f = hand();
    f.result.landmarks[0][8].x = NaN;
    expect(new TrackingAdapter('air-slice').adapt(f, 0).tracked).toBe(false);
    const degenerate = hand();
    degenerate.result.landmarks[0][0] = point(0.5, 0.5);
    expect(new TrackingAdapter('air-slice').adapt(degenerate, 0).tracked).toBe(false);
  });
  it('resets smoothing after loss instead of drawing a long reacquisition stroke', () => {
    const a = new TrackingAdapter('air-sketch'),
      f = hand();
    a.adapt(f, 0);
    a.lost();
    f.result.landmarks[0][8] = point(0.1, 0.2);
    expect(a.adapt(f, 0.2).point.x).toBeCloseTo(0.9);
  });
  it('maps mirrored object boxes using the actual camera dimensions', () => {
    expect(
      normalizedBox({ originX: 100, originY: 50, width: 200, height: 100 }, 1000, 500),
    ).toEqual({ originX: 0.7, originY: 0.1, width: 0.2, height: 0.2 });
  });
  it('supports visible seated arms when hips are outside the camera', () => {
    const p = Array.from({ length: 33 }, () => point());
    p[11] = point(0.4, 0.3);
    p[12] = point(0.6, 0.3);
    p[13] = point(0.2, 0.3);
    p[14] = point(0.8, 0.3);
    p[15] = point(0.1, 0.3);
    p[16] = point(0.9, 0.3);
    p[23].visibility = 0;
    p[24].visibility = 0;
    expect(poseAngles(p)).toEqual([90, 90, 180, 180]);
  });
  it('derives wrist speed from camera-frame time and rejects low-visibility elbows', () => {
    const p = Array.from({ length: 33 }, () => point());
    p[11] = point(0.4, 0.3);
    p[12] = point(0.6, 0.3);
    const f: Extract<VisionResult, { kind: 'pose' }> = {
      kind: 'pose',
      result: { landmarks: [p], worldLandmarks: [p], segmentationMasks: [], close: () => {} },
    };
    const a = new TrackingAdapter('air-box');
    expect(a.adapt(f, 0).velocity).toBeUndefined();
    p[15] = point(0.6, 0.5);
    const next = a.adapt(f, 0.1);
    expect(next.velocity).toBeGreaterThan(0);
    expect(next.velocity).toBeLessThan(5);
    p[13].visibility = 0.2;
    expect(a.adapt(f, 0.2).tracked).toBe(false);
  });
  it('adapts frequency without dropping below a supported latency floor', () => {
    expect(inferenceInterval(1)).toBe(33);
    expect(inferenceInterval(60)).toBeGreaterThan(33);
    expect(inferenceInterval(10000)).toBe(150);
  });
});
