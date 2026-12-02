import {
  FilesetResolver,
  HandLandmarker,
  FaceLandmarker,
  PoseLandmarker,
  GestureRecognizer,
  ObjectDetector,
} from '@mediapipe/tasks-vision';
import type { ModelKind } from '../types';
export type VisionModel =
  HandLandmarker | FaceLandmarker | PoseLandmarker | GestureRecognizer | ObjectDetector;
export class VisionModelManager {
  model: VisionModel | null = null;
  private generation = 0;
  async load(kind: ModelKind) {
    this.close();
    const generation = this.generation;
    const files = await FilesetResolver.forVisionTasks('/wasm');
    if (generation !== this.generation) return null;
    const modelAssetPath = `/models/${kind}.${kind === 'object' ? 'tflite' : 'task'}`;
    const create = async (delegate: 'GPU' | 'CPU'): Promise<VisionModel> => {
      const baseOptions = { modelAssetPath, delegate };
      const common = {
        baseOptions,
        runningMode: 'VIDEO' as const,
        ...(typeof document === 'undefined' && typeof OffscreenCanvas !== 'undefined'
          ? { canvas: new OffscreenCanvas(640, 480) }
          : {}),
      };
      switch (kind) {
        case 'hand':
          return HandLandmarker.createFromOptions(files, { ...common, numHands: 1 });
        case 'face':
          return FaceLandmarker.createFromOptions(files, {
            ...common,
            numFaces: 1,
            outputFaceBlendshapes: true,
          });
        case 'pose':
          return PoseLandmarker.createFromOptions(files, { ...common, numPoses: 1 });
        case 'gesture':
          return GestureRecognizer.createFromOptions(files, { ...common, numHands: 1 });
        case 'object':
          return ObjectDetector.createFromOptions(files, {
            ...common,
            scoreThreshold: 0.55,
            maxResults: 5,
          });
      }
    };
    let model: VisionModel;
    try {
      model = await create('GPU');
    } catch {
      if (generation !== this.generation) return null;
      model = await create('CPU');
    }
    if (generation !== this.generation) {
      model.close();
      return null;
    }
    this.model = model;
    return model;
  }
  close() {
    this.generation++;
    this.model?.close();
    this.model = null;
  }
}
export function infer(model: VisionModel, source: HTMLVideoElement | ImageBitmap, time: number) {
  if (model instanceof GestureRecognizer)
    return { kind: 'gesture' as const, result: model.recognizeForVideo(source, time) };
  if (model instanceof HandLandmarker)
    return { kind: 'hand' as const, result: model.detectForVideo(source, time) };
  if (model instanceof FaceLandmarker)
    return { kind: 'face' as const, result: model.detectForVideo(source, time) };
  if (model instanceof PoseLandmarker)
    return { kind: 'pose' as const, result: model.detectForVideo(source, time) };
  return { kind: 'object' as const, result: model.detectForVideo(source, time) };
}
export type VisionResult = ReturnType<typeof infer>;
