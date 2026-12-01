import { describe, expect, it } from 'vitest';
import {
  initialGraphicsQuality,
  PerformanceManager,
  qualityScale,
} from '../engine/PerformanceManager';

describe('graphics quality management', () => {
  it('maps explicit presets to real render scales', () => {
    expect(qualityScale).toEqual({ low: 1, medium: 1.5, high: 2 });
    expect(initialGraphicsQuality('medium')).toBe('medium');
  });

  it('starts Auto conservatively on constrained hardware', () => {
    expect(initialGraphicsQuality('auto', { cores: 2, memory: 2 })).toBe('low');
    expect(initialGraphicsQuality('auto', { cores: 6, memory: 4 })).toBe('medium');
    expect(initialGraphicsQuality('auto', { cores: 12, memory: 12 })).toBe('high');
  });

  it('reduces Auto quality after sustained low frame cadence', () => {
    const manager = new PerformanceManager('auto');
    manager.quality = 'high';
    for (let i = 0; i < 60; i++) manager.sample(28, 6_000 + i);
    expect(manager.quality).toBe('medium');
  });

  it('recovers Auto quality after sustained headroom', () => {
    const manager = new PerformanceManager('auto');
    manager.quality = 'low';
    for (let i = 0; i < 60; i++) manager.sample(60, 6_000 + i);
    expect(manager.quality).toBe('medium');
  });
});
