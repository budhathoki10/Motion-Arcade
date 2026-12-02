import type { GameDefinition } from '../types';
export const games: GameDefinition[] = [
  {
    id: 'air-slice',
    name: 'AirSlice',
    category: 'Hands',
    model: 'hand',
    color: '#d5f36b',
    description: 'A fingertip. A blade. A very juicy high score.',
    instructions:
      'Move your index finger through fruit. Slice as many as you can before time runs out. Missed fruit and bombs reduce your score but do not end the session.',
    fallback: 'Drag your mouse or finger across the fruit.',
    symbol: 'slice',
  },
  {
    id: 'face-fly',
    name: 'FaceFly',
    category: 'Face',
    model: 'face',
    color: '#22d3ee',
    description: 'Open your mouth. Spread your wings.',
    instructions:
      'Keep your mouth open to rise and close it to descend, or select head-nod control. Contacts reduce your score but do not end the session.',
    fallback: 'Camera tracking is required for play.',
    symbol: 'fly',
  },
  {
    id: 'finger-shot',
    name: 'FingerShot',
    category: 'Hands',
    model: 'hand',
    color: '#e79d69',
    description: 'Pinch to fire. Defend your corner of the cosmos.',
    instructions:
      'Move your index finger to steer. Pinch thumb and index to fire. Defeat as many enemies as possible before time runs out; escaped enemies reduce your score.',
    fallback: 'Camera tracking is required for play.',
    symbol: 'ship',
  },
  {
    id: 'air-box',
    name: 'AirBox',
    category: 'Body',
    model: 'pose',
    color: '#fb923c',
    description: 'Reach for the rhythm. Hit every target.',
    instructions:
      'Make gentle, controlled reaches with either wrist and hit as many targets as possible before time runs out. Missed targets reduce your score but do not end the session. Seated mode is available.',
    fallback: 'Camera tracking is required for play.',
    symbol: 'box',
  },
  {
    id: 'pose-rush',
    name: 'PoseRush',
    category: 'Body',
    model: 'pose',
    color: '#4ade80',
    description: 'Find your shape. Hold your moment.',
    instructions:
      'Match the illustrated arm angles and hold for one second. Choose seated mode for upper-body poses.',
    fallback:
      'Interactive demonstration only: adjust the two arm sliders to match. Demo results stay separate.',
    symbol: 'pose',
  },
  {
    id: 'air-sketch',
    name: 'AirSketch',
    category: 'Hands',
    model: 'hand',
    color: '#facc15',
    description: 'Make a little art out of thin air.',
    instructions:
      'Pinch to draw with your index finger. Release to lift the brush. Try a geometric challenge.',
    fallback: 'Drag mouse or touch to draw.',
    symbol: 'sketch',
  },
  {
    id: 'gesture-battle',
    name: 'GestureBattle',
    category: 'Hands',
    model: 'gesture',
    color: '#e6bd87',
    description: 'Rock. Paper. Scissors. Real hands, real stakes.',
    instructions:
      'Hold a fist, open palm, or victory sign steadily for half a second. Release your gesture between rounds.',
    fallback: 'Choose Rock, Paper, or Scissors using buttons.',
    symbol: 'gesture',
  },
  {
    id: 'head-runner',
    name: 'HeadRunner',
    category: 'Face',
    model: 'face',
    color: '#38bdf8',
    description: 'Lean into the fast lane.',
    instructions:
      'Move your head gently left or right. Return to center before changing lanes again.',
    fallback: 'Left/right arrow keys or on-screen lane buttons.',
    symbol: 'runner',
  },
  {
    id: 'object-hunt',
    name: 'ObjectHunt',
    category: 'Objects',
    model: 'object',
    color: '#2dd4bf',
    description: 'Turn your room into a scavenger hunt.',
    instructions:
      'Show the requested object to the camera. Hold it visibly for 0.7 seconds. Skip anything out of reach. Stay in place.',
    fallback: 'Camera required. No simulated object detection.',
    symbol: 'hunt',
  },
  {
    id: 'blink-battle',
    name: 'BlinkBattle',
    category: 'Face',
    model: 'face',
    color: '#e99481',
    description: 'See the signal. Blink on instinct.',
    instructions:
      'Blink naturally when the green cue appears. Blink normally between cues too. Take a break after each short round.',
    fallback: 'Press Space or tap when the green cue appears.',
    symbol: 'blink',
  },
];
export const findGame = (id: string | undefined) => games.find((g) => g.id === id);
