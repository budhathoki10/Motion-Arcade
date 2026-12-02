import type { GameId } from '../types';

export const gameGuides: Record<
  GameId,
  { summary: string; goal: string; tips: string; related: GameId }
> = {
  'air-slice': {
    summary: 'AirSlice is a free fruit-slicing webcam game controlled by your index fingertip.',
    goal: 'Sweep your fingertip through airborne fruit and slice as many as possible during your chosen session. Missed fruit and metallic bombs reduce your score but do not end play.',
    tips: 'Keep your index finger visible against an uncluttered background. Make short, smooth sweeps across the fruit rather than moving your whole arm quickly.',
    related: 'finger-shot',
  },
  'face-fly': {
    summary:
      'FaceFly is a free bird-flight webcam game controlled by opening your mouth or nodding your head.',
    goal: 'Keep your mouth open to make the eagle rise and close it to descend through the cliffs. Select head-nod control before enabling the camera if you prefer it.',
    tips: 'Keep your full face in view and calibrate while relaxed. Cliff and boundary contacts cost points but do not end the timed session.',
    related: 'head-runner',
  },
  'finger-shot': {
    summary:
      'FingerShot is a free space-shooter webcam game with fingertip steering and pinch-to-fire controls.',
    goal: 'Steer through enemy formations with your index finger. Pinch your thumb and index finger to fire, avoid incoming shots, and collect cyan shields.',
    tips: 'Keep your thumb and fingertip in frame together. Move smoothly across the camera view and relax your pinch when you want to stop firing.',
    related: 'air-slice',
  },
  'air-box': {
    summary:
      'AirBox is a free webcam target-training game that follows your shoulders, elbows and wrists.',
    goal: 'Reach either wrist toward training targets for points and combinations. Gentle controlled movement is enough; physical force does not improve detection.',
    tips: 'Clear your immediate space first. Keep both shoulders, elbows and wrists visible. Choose seated / low movement mode when a smaller range is more comfortable.',
    related: 'pose-rush',
  },
  'pose-rush': {
    summary: 'PoseRush is a free webcam pose-matching game based on your upper-body joint angles.',
    goal: 'Match the reference arm positions and hold the pose for one second. Use the live match feedback to adjust one arm at a time.',
    tips: 'Frame both shoulders, elbows and wrists, and avoid stretching beyond your comfortable range. Seated mode keeps the challenge focused on the upper body.',
    related: 'air-box',
  },
  'air-sketch': {
    summary: 'AirSketch is a free webcam drawing game that turns your fingertip into a brush.',
    goal: 'Pinch your thumb and index finger to draw, and release to lift the brush. Choose brushes and colours, undo or redo strokes, and export your drawing as a PNG.',
    tips: 'Keep your drawing hand visible and use steady strokes. Free drawing and timed geometric challenges run locally, without an external drawing-recognition service.',
    related: 'finger-shot',
  },
  'gesture-battle': {
    summary:
      'GestureBattle is a free webcam rock-paper-scissors game played with real hand gestures.',
    goal: 'Hold a fist for Rock, an open palm for Paper, or a victory sign for Scissors for half a second. Release the gesture between rounds.',
    tips: 'Face your palm toward the camera and separate your fingers clearly. Choose best of three, best of five or endless mode before starting.',
    related: 'air-sketch',
  },
  'head-runner': {
    summary: 'HeadRunner is a free highway webcam game controlled by gentle head movements.',
    goal: 'Move your head left or right to change lanes, avoid traffic and collect rewards as the road speeds up.',
    tips: 'Calibrate with your head centred and shoulders relaxed. Return to the centre between lane changes. Large or fast neck movements are unnecessary.',
    related: 'face-fly',
  },
  'object-hunt': {
    summary:
      'ObjectHunt is a free webcam scavenger-hunt game using supported household-object detection.',
    goal: 'Show the requested object clearly to the camera and hold it steady until detection is confirmed. The challenge uses bottle, cup, book, chair and cell phone labels supported by the installed model.',
    tips: 'Use good lighting and keep the object unobstructed. Skip a target if it is unavailable; never reach for anything outside your safe space.',
    related: 'gesture-battle',
  },
  'blink-battle': {
    summary: 'BlinkBattle is a free webcam reaction game that detects a blink after a visual cue.',
    goal: 'Wait for the reaction cue and blink in response. The game measures timing over short rounds and keeps your results in this browser.',
    tips: 'Face the camera with your eyes comfortably visible. Blink normally between cues. Do not hold your eyes open for prolonged periods.',
    related: 'face-fly',
  },
};
