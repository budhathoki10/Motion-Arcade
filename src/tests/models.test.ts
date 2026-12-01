import { describe, it, expect, vi, beforeEach } from 'vitest';
const mocks = vi.hoisted(() => ({ create: vi.fn(), resolve: vi.fn(), close: vi.fn() }));
vi.mock('@mediapipe/tasks-vision', () => {
  class Model {
    static createFromOptions = mocks.create;
  }
  return {
    FilesetResolver: { forVisionTasks: mocks.resolve },
    HandLandmarker: Model,
    FaceLandmarker: Model,
    PoseLandmarker: Model,
    GestureRecognizer: Model,
    ObjectDetector: Model,
  };
});
import { VisionModelManager } from '../vision/models';
beforeEach(() => {
  vi.clearAllMocks();
  mocks.resolve.mockResolvedValue({});
});
describe('model manager', () => {
  it('uses the pinned same-origin model and falls back from GPU to CPU', async () => {
    mocks.create
      .mockRejectedValueOnce(new Error('GPU unavailable'))
      .mockResolvedValueOnce({ close: mocks.close });
    const manager = new VisionModelManager();
    await manager.load('face');
    expect(mocks.resolve).toHaveBeenCalledWith('/wasm');
    expect(mocks.create.mock.calls[0][1]).toMatchObject({
      baseOptions: { modelAssetPath: '/models/face.task', delegate: 'GPU' },
      outputFaceBlendshapes: true,
      runningMode: 'VIDEO',
    });
    expect(mocks.create.mock.calls[1][1].baseOptions.delegate).toBe('CPU');
    manager.close();
    expect(mocks.close).toHaveBeenCalledOnce();
  });
  it('closes a model that finishes loading after the owner exits', async () => {
    let done!: (v: unknown) => void;
    mocks.create.mockImplementation(
      () =>
        new Promise((resolve) => {
          done = resolve;
        }),
    );
    const manager = new VisionModelManager(),
      pending = manager.load('hand');
    await Promise.resolve();
    manager.close();
    done({ close: mocks.close });
    expect(await pending).toBe(null);
    expect(mocks.close).toHaveBeenCalledOnce();
  });
  it('propagates CPU initialization failure for actionable recovery', async () => {
    mocks.create.mockRejectedValue(new Error('WASM missing'));
    await expect(new VisionModelManager().load('object')).rejects.toThrow('WASM missing');
    expect(mocks.create).toHaveBeenCalledTimes(2);
  });
});
