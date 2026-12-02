export type GameId =
  | 'air-slice'
  | 'face-fly'
  | 'finger-shot'
  | 'air-box'
  | 'pose-rush'
  | 'air-sketch'
  | 'gesture-battle'
  | 'head-runner'
  | 'object-hunt'
  | 'blink-battle';
export type ModelKind = 'hand' | 'face' | 'pose' | 'gesture' | 'object';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type QualityPreference = 'auto' | GraphicsQuality;
export type Point = { x: number; y: number; visibility?: number };
export type Input = {
  point: Point;
  secondary?: Point;
  bodyScale?: number;
  sampledAt?: number;
  eventTime?: number;
  velocity?: number;
  secondaryVelocity?: number;
  down: boolean;
  action: boolean;
  direction: number;
  gesture?: string;
  confidence: number;
  pose?: Point[];
  landmarks?: Point[];
  objects?: {
    label: string;
    score: number;
    box?: { originX: number; originY: number; width: number; height: number };
  }[];
  tracked: boolean;
};
export const neutralInput = (): Input => ({
  point: { x: 0.5, y: 0.5 },
  down: false,
  action: false,
  direction: 0,
  confidence: 0,
  tracked: false,
});
export type Metrics = Record<string, number>;
export type GameSnapshot = {
  score: number;
  lives: number;
  elapsed: number;
  over: boolean;
  message: string;
  metrics: Metrics;
  progress?: number;
  target?: string;
};
export type GameOptions = {
  difficulty: Difficulty;
  mode: string;
  durationSeconds: number;
  lowMovement: boolean;
  reducedMotion: boolean;
  quality: GraphicsQuality;
  sound: (kind: 'hit' | 'hurt' | 'win' | 'shoot') => void;
  random: () => number;
  now?: () => number;
  assets?: import('./engine/rendering/TextureManager').GameAssetPack;
  video?: HTMLVideoElement;
};
export interface ArcadeGame {
  snapshot: GameSnapshot;
  update(dt: number, input: Input): void;
  render(ctx: CanvasRenderingContext2D): void;
  pixiId?: GameId;
  renderPixi?(frame: import('./engine/rendering/PixiFrameRenderer').PixiFrame): void;
  command?(name: string, value?: string): void;
  dispose?(): void;
  setQuality?(quality: GraphicsQuality): void;
  resetInput?(): void;
  end?(): void;
}
export type GameDefinition = {
  id: GameId;
  name: string;
  category: string;
  model: ModelKind;
  color: string;
  description: string;
  instructions: string;
  fallback: string;
  symbol: string;
};
