import { describe, it, expect, vi, afterEach } from 'vitest';
import { CameraManager, cameraError } from '../vision/camera';
import { VisionSession } from '../vision/session';
vi.mock('../vision/models', () => ({
  VisionModelManager: class {
    load = vi.fn(async () => {
      throw new Error('model missing');
    });
    close = vi.fn();
  },
  infer: vi.fn(),
}));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
function cameraMock() {
  const stop = vi.fn(),
    addEventListener = vi.fn();
  const track = { stop, addEventListener, removeEventListener: vi.fn() };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  const video = document.createElement('video');
  video.play = vi.fn().mockResolvedValue(undefined);
  return { stop, stream, getUserMedia, video };
}
describe('camera lifecycle and failure recovery', () => {
  it('requests video only after start, selects device, and releases tracks', async () => {
    const mock = cameraMock(),
      camera = new CameraManager();
    expect(mock.getUserMedia).not.toHaveBeenCalled();
    await camera.start(mock.video, 'device-1');
    expect(mock.getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        audio: false,
        video: expect.objectContaining({ deviceId: { exact: 'device-1' } }),
      }),
    );
    camera.stop();
    expect(mock.stop).toHaveBeenCalledOnce();
  });
  it('stops a stream that arrives after exit', async () => {
    const mock = cameraMock();
    let resolve!: (stream: unknown) => void;
    mock.getUserMedia.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const camera = new CameraManager(),
      pending = camera.start(mock.video);
    camera.stop();
    resolve(mock.stream);
    expect(await pending).toBe(false);
    expect(mock.stop).toHaveBeenCalled();
  });
  it('cleans up after video playback or model initialization failure', async () => {
    const mock = cameraMock();
    mock.video.play = vi.fn().mockRejectedValue(new Error('playback blocked'));
    const camera = new CameraManager();
    await expect(camera.start(mock.video)).rejects.toThrow('playback blocked');
    expect(mock.stop).toHaveBeenCalled();
    mock.video.play = vi.fn().mockResolvedValue(undefined);
    const session = new VisionSession(
      { id: 'face-fly', model: 'face' } as Parameters<VisionSession['start']>[0],
      1,
    );
    const error = vi.fn();
    await session.start(
      { id: 'face-fly', model: 'face' } as Parameters<VisionSession['start']>[0],
      mock.video,
      '',
      vi.fn(),
      vi.fn(),
      error,
    );
    expect(error).toHaveBeenCalledWith(expect.stringContaining('model missing'));
    expect(session.camera.stream).toBe(null);
  });
  it('provides actionable denied, unavailable, and busy camera messages', () => {
    expect(cameraError(new DOMException('denied', 'NotAllowedError'))).toContain('site settings');
    expect(cameraError(new DOMException('missing', 'NotFoundError'))).toContain('Connect a webcam');
    expect(cameraError(new DOMException('busy', 'NotReadableError'))).toContain(
      'Close other camera apps',
    );
  });
});
