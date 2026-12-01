import type { GraphicsQuality, QualityPreference } from '../types';

export const qualityScale: Record<GraphicsQuality, number> = {
  low: 1,
  medium: 1.5,
  high: 2,
};

export function initialGraphicsQuality(
  preference: QualityPreference,
  device = {
    cores: typeof navigator === 'undefined' ? 8 : navigator.hardwareConcurrency || 4,
    memory:
      typeof navigator === 'undefined'
        ? 8
        : ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4),
  },
): GraphicsQuality {
  if (preference !== 'auto') return preference;
  if (device.cores <= 4 || device.memory <= 3) return 'low';
  if (device.cores <= 8 || device.memory <= 6) return 'medium';
  return 'high';
}

export class PerformanceManager {
  quality: GraphicsQuality;
  private samples: number[] = [];
  private lastChange = 0;
  constructor(readonly preference: QualityPreference) {
    this.quality = initialGraphicsQuality(preference);
  }
  sample(fps: number, now: number) {
    if (this.preference !== 'auto' || !Number.isFinite(fps) || fps <= 0) return this.quality;
    this.samples.push(fps);
    if (this.samples.length > 120) this.samples.shift();
    if (this.samples.length < 60 || now - this.lastChange < 5_000) return this.quality;
    const average = this.samples.reduce((sum, value) => sum + value, 0) / this.samples.length;
    const previous = this.quality;
    if (average < 36) this.quality = this.quality === 'high' ? 'medium' : 'low';
    else if (average > 56) this.quality = this.quality === 'low' ? 'medium' : 'high';
    if (this.quality !== previous) {
      this.lastChange = now;
      this.samples = [];
    }
    return this.quality;
  }
}
