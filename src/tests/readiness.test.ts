import { describe, expect, it } from 'vitest';
import { neutralInput } from '../types';
import { TrackingReadiness, trackingState } from '../vision/readiness';

describe('pre-game tracking verification', () => {
  it('freezes brief tracking loss, recovers on a valid sample and pauses sustained or stale loss', () => {
    const input = neutralInput();
    expect(trackingState(input, 1100, 1100, 1000)).toBe('recovering');
    expect(trackingState(input, 1201, 1200, 1000)).toBe('lost');
    expect(trackingState({ ...input, tracked: true }, 1150, 1150, 1150)).toBe('ready');
    expect(trackingState({ ...input, tracked: true }, 1801, 1000, 1000)).toBe('lost');
  });
  it.each(['hand', 'face', 'pose', 'gesture'] as const)(
    '%s needs stable, fresh tracking',
    (model) => {
      const gate = new TrackingReadiness(model);
      const tracked = { ...neutralInput(), tracked: true };
      gate.update(tracked, 0);
      expect(gate.ready(349)).toBe(false);
      gate.update(tracked, 350);
      expect(gate.ready(350)).toBe(true);
      expect(gate.ready(1101)).toBe(false);
      gate.update(tracked, 1101);
      expect(gate.ready(1101)).toBe(false);
      gate.update(tracked, 1451);
      expect(gate.ready(1451)).toBe(true);
      gate.update(neutralInput(), 1460);
      expect(gate.ready(1460)).toBe(false);
    },
  );
  it('requires a confident supported object, not merely an active detector', () => {
    const gate = new TrackingReadiness('object');
    const input = { ...neutralInput(), tracked: true, objects: [{ label: 'cat', score: 0.99 }] };
    gate.update(input, 0);
    gate.update(input, 500);
    expect(gate.ready(500)).toBe(false);
    input.objects = [{ label: 'book', score: 0.59 }];
    gate.update(input, 600);
    expect(gate.ready(1000)).toBe(false);
    input.objects = [{ label: 'book', score: 0.9 }];
    gate.update(input, 1100);
    gate.update(input, 1500);
    expect(gate.ready(1500)).toBe(true);
    gate.reset();
    expect(gate.ready(1500)).toBe(false);
  });
});
