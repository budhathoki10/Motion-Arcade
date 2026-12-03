import { CameraManager, cameraError } from './camera';
import { VisionModelManager, infer } from './models';
import { TrackingAdapter } from './trackers';
import { VisionWorkerClient } from './worker-client';
import type { GameDefinition, Input } from '../types';
import { inferenceInterval } from '../engine/math';
export class VisionSession {
  camera = new CameraManager();
  models = new VisionModelManager();
  worker: VisionWorkerClient | null = null;
  adapter: TrackingAdapter;
  frame = 0;
  stopped = false;
  lastVideoTime = -1;
  lastInference = 0;
  interval = 16;
  busy = false;
  constructor(game: GameDefinition, sensitivity: number, nod = false) {
    this.adapter = new TrackingAdapter(game.id, sensitivity, nod);
  }
  async start(
    game: GameDefinition,
    video: HTMLVideoElement,
    cameraId: string,
    onInput: (input: Input) => void,
    onStatus: (status: string) => void,
    onError: (message: string) => void,
  ) {
    try {
      onStatus('Requesting camera');
      if (
        !(await this.camera.start(video, cameraId, () => {
          this.stop();
          onError('Camera disconnected. Reconnect it, then retry.');
        }))
      )
        return;
      onStatus('Loading local vision model');
      if (
        typeof Worker !== 'undefined' &&
        typeof OffscreenCanvas !== 'undefined' &&
        typeof createImageBitmap !== 'undefined'
      ) {
        try {
          this.worker = new VisionWorkerClient();
          await this.worker.load(game.model);
        } catch {
          this.worker?.close();
          this.worker = null;
        }
      }
      if (this.stopped) return;
      const model = this.worker ? null : await this.models.load(game.model);
      if (this.stopped || (!model && !this.worker)) return;
      onStatus(`Camera active · ${this.worker ? 'worker' : 'main thread'} inference`);
      const process = async (now: number) => {
        this.busy = true;
        const began = performance.now();
        try {
          const result = this.worker
            ? await this.worker.infer(video, now)
            : infer(model!, video, now);
          if (!this.stopped && result) {
            if (!document.hidden)
              onInput(
                this.adapter.adapt(result, now / 1000, {
                  width: video.videoWidth || 640,
                  height: video.videoHeight || 480,
                }),
              );
            this.interval = inferenceInterval(performance.now() - began, this.interval, 16);
          }
        } catch (e) {
          if (!this.stopped) {
            this.stop();
            onError(
              `Vision inference failed: ${e instanceof Error ? e.message : 'unknown error'}. Check your camera and retry.`,
            );
          }
        } finally {
          this.busy = false;
        }
      };
      const loop = (now: number) => {
        if (this.stopped) return;
        this.frame = requestAnimationFrame(loop);
        if (
          this.busy ||
          document.hidden ||
          video.readyState < 2 ||
          video.currentTime === this.lastVideoTime ||
          now - this.lastInference < this.interval
        )
          return;
        this.lastVideoTime = video.currentTime;
        this.lastInference = now;
        void process(now);
      };
      this.frame = requestAnimationFrame(loop);
    } catch (e) {
      this.stop();
      onError(`${cameraError(e)} If model loading failed, run npm run models:download and retry.`);
    }
  }
  stop() {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    this.camera.stop();
    this.worker?.close();
    this.worker = null;
    this.models.close();
  }
}
