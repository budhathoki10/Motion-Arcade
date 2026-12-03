import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
const mocks = vi.hoisted(() => ({
  infer: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  load: vi.fn(),
  close: vi.fn(),
}));
vi.mock('../vision/camera', () => ({
  CameraManager: class {
    start = mocks.start;
    stop = mocks.stop;
  },
  cameraError: (e: Error) => e.message,
}));
vi.mock('../vision/models', () => ({
  VisionModelManager: class {
    load = mocks.load;
    close = mocks.close;
  },
  infer: mocks.infer,
}));
import { VisionSession } from '../vision/session';
import { games } from '../data/games';
let callback: FrameRequestCallback;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.start.mockResolvedValue(true);
  mocks.load.mockResolvedValue({});
  mocks.infer.mockReturnValue({ kind: 'object', result: { detections: [] } });
  vi.stubGlobal('Worker', undefined);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((fn) => {
      callback = fn;
      return 1;
    }),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function setup(game = games[8]) {
  const s = new VisionSession(game, 1),
    video = document.createElement('video');
  Object.defineProperties(video, {
    readyState: { value: 4 },
    videoWidth: { value: 1280 },
    videoHeight: { value: 720 },
  });
  const input = vi.fn(),
    error = vi.fn();
  await s.start(game, video, '', input, vi.fn(), error);
  return { s, video, input, error };
}
describe('inference scheduling and cleanup', () => {
  it.each(games)(
    '$id samples fresh frames at 60 Hz when inference is fast, without duplicates',
    async (game) => {
      const { s, video } = await setup(game);
      callback(100);
      await Promise.resolve();
      video.currentTime = 1 / 60;
      callback(100 + 1000 / 60);
      await Promise.resolve();
      expect(mocks.infer).toHaveBeenCalledTimes(2);
      callback(150);
      expect(mocks.infer).toHaveBeenCalledTimes(2);
      s.stop();
    },
  );
  it('processes each video frame once with monotonic timestamps', async () => {
    const { s, video, input } = await setup();
    callback(100);
    await Promise.resolve();
    expect(mocks.infer).toHaveBeenCalledTimes(1);
    callback(200);
    await Promise.resolve();
    expect(mocks.infer).toHaveBeenCalledTimes(1);
    video.currentTime = 0.1;
    callback(300);
    await Promise.resolve();
    expect(mocks.infer).toHaveBeenCalledTimes(2);
    expect(mocks.infer.mock.calls.map((c) => c[2])).toEqual([100, 300]);
    expect(input).toHaveBeenCalledTimes(2);
    s.stop();
  });
  it('does not infer while hidden and cancels resources on stop', async () => {
    const { s } = await setup();
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    callback(100);
    expect(mocks.infer).not.toHaveBeenCalled();
    s.stop();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(mocks.stop).toHaveBeenCalled();
    expect(mocks.close).toHaveBeenCalled();
  });
  it('releases camera/model when inference throws and stops further work', async () => {
    const { s, error } = await setup();
    mocks.infer.mockImplementationOnce(() => {
      throw new Error('inference broken');
    });
    callback(100);
    await Promise.resolve();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('inference broken'));
    expect(s.stopped).toBe(true);
    expect(mocks.stop).toHaveBeenCalled();
  });
});
