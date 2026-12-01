import { VisionModelManager, infer } from './models';
import type { ModelKind } from '../types';
const manager = new VisionModelManager();
self.onmessage = async (
  event: MessageEvent<{ id: number; kind?: ModelKind; bitmap?: ImageBitmap; time: number }>,
) => {
  const { id, kind, bitmap, time } = event.data;
  try {
    if (kind) {
      await manager.load(kind);
      self.postMessage({ id, ready: true });
    } else if (bitmap && manager.model) {
      const result = infer(manager.model, bitmap, time);
      self.postMessage({ id, result });
    }
  } catch (error) {
    self.postMessage({
      id,
      error: error instanceof Error ? error.message : 'Worker inference failed',
    });
  } finally {
    bitmap?.close();
  }
};
