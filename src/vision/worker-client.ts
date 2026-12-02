import type { ModelKind } from '../types';
import type { VisionResult } from './models';
export class VisionWorkerClient {
  worker: Worker;
  next = 0;
  closed = false;
  pending = new Map<
    number,
    {
      resolve: (result: VisionResult | undefined) => void;
      reject: (e: Error) => void;
      timer: ReturnType<typeof setTimeout>;
    }
  >();
  constructor() {
    this.worker = new Worker(new URL('./worker.ts', import.meta.url));
    this.worker.onmessage = (event) => {
      const p = this.pending.get(event.data.id);
      if (!p) return;
      clearTimeout(p.timer);
      this.pending.delete(event.data.id);
      if (event.data.error) p.reject(new Error(event.data.error));
      else p.resolve(event.data.result);
    };
    this.worker.onerror = (event) => {
      event.preventDefault();
      this.close();
    };
  }
  request(message: Record<string, unknown>, transfer: Transferable[] = [], timeout = 45000) {
    return new Promise<VisionResult | undefined>((resolve, reject) => {
      if (this.closed) {
        reject(new Error('Vision worker stopped'));
        return;
      }
      const id = ++this.next;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('Vision worker timed out'));
      }, timeout);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.worker.postMessage({ ...message, id }, transfer);
      } catch (e) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(e instanceof Error ? e : new Error('Cannot transfer video frame'));
      }
    });
  }
  async load(kind: ModelKind) {
    await this.request({ kind, time: 0 });
  }
  async infer(video: HTMLVideoElement, time: number) {
    const bitmap = await createImageBitmap(video);
    if (this.closed) {
      bitmap.close();
      throw new Error('Vision worker stopped');
    }
    try {
      return await this.request({ bitmap, time }, [bitmap], 5000);
    } catch (e) {
      bitmap.close();
      throw e;
    }
  }
  close() {
    this.closed = true;
    this.worker.terminate();
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(new Error('Vision worker stopped'));
    }
    this.pending.clear();
  }
}
