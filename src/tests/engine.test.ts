import { describe, it, expect } from 'vitest';
import {
  angle,
  segmentCircle,
  circles,
  sliceScore,
  progression,
  mapPoint,
  Smoother,
  Hysteresis,
  StableSignal,
  poseSimilarity,
  poseAngles,
  gameDelta,
} from '../engine/math';
import { TrackingAdapter } from '../vision/trackers';
import type { VisionResult } from '../vision/models';
describe('physics and time', () => {
  it('intersects swept blades, including zero-length and tangent segments', () => {
    expect(segmentCircle({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 1 }, 1)).toBe(true);
    expect(segmentCircle({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 4, y: 0 }, 1)).toBe(false);
    expect(segmentCircle({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 3 }, 1)).toBe(false);
    expect(circles({ x: 0, y: 0 }, 2, { x: 4, y: 0 }, 2)).toBe(true);
  });
  it('scores combos once and increases difficulty with bounded progression', () => {
    expect(sliceScore(1)).toBe(10);
    expect(sliceScore(3)).toBe(40);
    expect(progression(90, 'normal')).toBe(2);
    expect(progression(900, 'hard')).toBeCloseTo(3.25);
  });
  it('clamps large or negative frame deltas', () => {
    expect(gameDelta(10000, 0)).toBe(0.05);
    expect(gameDelta(0, 100)).toBe(0);
    expect(gameDelta(16, 0)).toBe(0.016);
  });
});
describe('tracking math', () => {
  it('maps mirrored coordinates and smooths input without drifting first sample', () => {
    expect(mapPoint({ x: 0.2, y: 1.2 })).toEqual({ x: 0.8, y: 1 });
    expect(mapPoint({ x: 0.2, y: 0.5 }, false).x).toBe(0.2);
    const s = new Smoother();
    s.update({ x: 0, y: 0 });
    expect(s.update({ x: 1, y: 1 }, 0.5)).toEqual({ x: 0.5, y: 0.5 });
    s.reset();
    expect(s.update({ x: 1, y: 1 })).toEqual({ x: 1, y: 1 });
  });
  it('debounces pinch with distinct opening and closing thresholds', () => {
    const h = new Hysteresis(0.3, 0.5);
    expect(h.update(0.25)).toEqual({ active: true, rising: true });
    expect(h.update(0.4)).toEqual({ active: true, rising: false });
    expect(h.update(0.6).active).toBe(false);
  });
  it('requires stability and an intervening release to repeat', () => {
    const s = new StableSignal();
    expect(s.update('Rock', 0)).toBe(null);
    expect(s.update('Rock', 0.3)).toBe(null);
    expect(s.update('Rock', 0.6)).toBe('Rock');
    expect(s.update('Rock', 2)).toBe(null);
    s.update('', 2.1);
    s.update('Rock', 2.2);
    expect(s.update('Rock', 2.8)).toBe('Rock');
  });
  it('compares scale-independent joint angles and ignores occluded joints', () => {
    expect(angle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBe(90);
    expect(poseSimilarity([90, 90, 180, 180], [90, 90, 180, 180])).toBe(1);
    expect(poseSimilarity([0, 0, 0, 0], [180, 180, 180, 180])).toBe(0);
    const p = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0.1 }));
    expect(poseAngles(p)).toBe(null);
  });
  it('uses real result fields for mouth edges and blink cooldown', () => {
    const adapter = new TrackingAdapter('face-fly');
    const frame = (jaw: number, blink = 0): VisionResult => ({
      kind: 'face',
      result: {
        faceLandmarks: [
          [...Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }))],
        ],
        faceBlendshapes: [
          {
            categories: [
              { categoryName: 'jawOpen', score: jaw, index: 0, displayName: '' },
              { categoryName: 'eyeBlinkLeft', score: blink, index: 1, displayName: '' },
              { categoryName: 'eyeBlinkRight', score: blink, index: 2, displayName: '' },
            ],
            headIndex: 0,
            headName: '',
          },
        ],
        facialTransformationMatrixes: [],
      },
    });
    expect(adapter.adapt(frame(0), 0).action).toBe(false);
    expect(adapter.adapt(frame(0.8), 0.1).action).toBe(false);
    expect(adapter.adapt(frame(0.8), 0.2).action).toBe(true);
    adapter.adapt(frame(0), 0.3);
    expect(adapter.adapt(frame(0.8), 0.4).action).toBe(false);
    expect(adapter.adapt(frame(0.8), 0.46).action).toBe(true);
    const eyes = new TrackingAdapter('blink-battle');
    eyes.adapt(frame(0), 0);
    expect(eyes.adapt(frame(0, 0.9), 0.3).action).toBe(false);
    expect(eyes.adapt(frame(0, 0.9), 0.34).action).toBe(true);
    expect(eyes.adapt(frame(0, 0.9), 0.4).action).toBe(false);
  });
  it('normalizes pinch distance against palm size using synthetic landmarks', () => {
    const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 }));
    p[0] = { x: 0.5, y: 0.8, z: 0, visibility: 1 };
    p[9] = { x: 0.5, y: 0.5, z: 0, visibility: 1 };
    p[4] = { x: 0.51, y: 0.4, z: 0, visibility: 1 };
    p[8] = { x: 0.5, y: 0.4, z: 0, visibility: 1 };
    const tracker = new TrackingAdapter('finger-shot');
    const result: VisionResult = {
      kind: 'hand',
      result: {
        landmarks: [p],
        worldLandmarks: [p],
        handedness: [[{ categoryName: 'Right', displayName: 'Right', score: 0.95, index: 0 }]],
        handednesses: [],
      },
    };
    expect(tracker.adapt(result, 0).down).toBe(true);
    p[4] = { x: 0.8, y: 0.4, z: 0, visibility: 1 };
    expect(tracker.adapt(result, 0.1).down).toBe(false);
  });
});
