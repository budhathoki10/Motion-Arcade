import type { Input, ModelKind } from '../types';

export const trackingRequirement: Record<ModelKind, string> = {
  hand: 'Index finger and hand',
  face: 'Face',
  pose: 'Shoulders, elbows and wrists',
  gesture: 'Hand',
  object: 'Supported household object',
};

const supportedObjects = new Set(['bottle', 'cup', 'book', 'chair', 'cell phone']);

// Adapter.tracked already validates the landmarks required by its model family.
export class TrackingReadiness {
  private since: number | null = null;
  private lastSample = -Infinity;
  constructor(private model: ModelKind) {}
  reset() {
    this.since = null;
    this.lastSample = -Infinity;
  }
  update(input: Input, now: number) {
    const detected =
      input.tracked &&
      (this.model !== 'object' ||
        input.objects?.some((item) => supportedObjects.has(item.label) && item.score >= 0.6));
    if (!detected) this.since = null;
    else if (this.since === null || now - this.lastSample > 750) this.since = now;
    this.lastSample = now;
  }
  ready(now: number) {
    return this.since !== null && now - this.since >= 350 && now - this.lastSample <= 750;
  }
}
