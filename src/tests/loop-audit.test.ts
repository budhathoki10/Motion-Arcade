import { describe, it, expect, vi, afterEach } from 'vitest';
import { GameLoop } from '../engine/loop';
import { neutralInput } from '../types';
import type { ArcadeGame } from '../types';
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
describe('render clock and physics clock', () => {
  it('reports actual paint FPS while clamping physics delta and freezing paused updates', async () => {
    let frame!: FrameRequestCallback;
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((fn) => {
        frame = fn;
        return 1;
      }),
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    vi.spyOn(performance, 'now').mockReturnValue(0);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () =>
        ({
          setTransform: vi.fn(),
        }) as never,
    );
    const game: ArcadeGame = {
      snapshot: { score: 0, lives: 3, elapsed: 0, over: false, message: '', metrics: {} },
      update: vi.fn(),
      render: vi.fn(),
    };
    const loop = new GameLoop(document.createElement('canvas'), game, neutralInput, vi.fn());
    await loop.start();
    loop.paused = false;
    frame(100);
    expect(loop.fps).toBe(10);
    expect(game.update).toHaveBeenCalledWith(0.05, expect.any(Object));
    loop.paused = true;
    frame(200);
    frame(250);
    expect(game.update).toHaveBeenCalledTimes(1);
    expect(loop.fps).toBe(7);
    loop.dispose();
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});
