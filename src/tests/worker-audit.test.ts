import { describe, it, expect, vi, afterEach } from 'vitest';
import { VisionWorkerClient } from '../vision/worker-client';
afterEach(() => vi.unstubAllGlobals());
describe('worker transfer cleanup', () => {
  it('releases bitmaps and pending timers when transfer fails', async () => {
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => ({ close })),
    );
    vi.stubGlobal(
      'Worker',
      class {
        onmessage = null;
        onerror = null;
        postMessage() {
          throw new Error('transfer failed');
        }
        terminate() {}
      },
    );
    const client = new VisionWorkerClient();
    await expect(client.infer(document.createElement('video'), 1)).rejects.toThrow(
      'transfer failed',
    );
    expect(close).toHaveBeenCalledOnce();
    expect(client.pending.size).toBe(0);
    client.close();
  });
  it('closes a bitmap that resolves after the session exits', async () => {
    let resolve!: (bitmap: unknown) => void;
    const close = vi.fn();
    vi.stubGlobal(
      'createImageBitmap',
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const post = vi.fn();
    vi.stubGlobal(
      'Worker',
      class {
        onmessage = null;
        onerror = null;
        postMessage = post;
        terminate() {}
      },
    );
    const client = new VisionWorkerClient(),
      pending = client.infer(document.createElement('video'), 1);
    client.close();
    resolve({ close });
    await expect(pending).rejects.toThrow('stopped');
    expect(close).toHaveBeenCalledOnce();
    expect(post).not.toHaveBeenCalled();
  });
});
