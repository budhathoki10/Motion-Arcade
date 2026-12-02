import { create } from 'zustand';
import { games } from '../data/games';
import type { Difficulty, GameId, Metrics } from '../types';
import type { QualityPreference } from '../types';
export type Settings = {
  volume: number;
  sound: boolean;
  cameraId: string;
  preview: boolean;
  landmarks: boolean;
  handSensitivity: number;
  gestureSensitivity: number;
  headSensitivity: number;
  sessionSeconds: number;
  reducedMotion: boolean;
  quality: QualityPreference;
  contrast: boolean;
  input: 'fallback' | 'camera';
  debug: boolean;
};
export const defaults: Settings = {
  volume: 0.45,
  sound: true,
  cameraId: '',
  preview: true,
  landmarks: false,
  handSensitivity: 1,
  gestureSensitivity: 1,
  headSensitivity: 1,
  sessionSeconds: 60,
  reducedMotion: false,
  quality: 'auto',
  contrast: false,
  input: 'camera',
  debug: false,
};
export type Result = {
  id: string;
  game: GameId;
  score: number;
  difficulty: Difficulty;
  seconds: number;
  at: string;
  metrics: Metrics;
  demo: boolean;
};
export type Progress = {
  version: 1;
  profile: { name: string; avatar: string };
  settings: Settings;
  results: Result[];
  totals: Metrics;
  unlocked: string[];
  challenges: Record<string, number>;
};
export const fresh = (): Progress => ({
  version: 1,
  profile: { name: 'Player One', avatar: 'orbit' },
  settings: { ...defaults },
  results: [],
  totals: {},
  unlocked: [],
  challenges: {},
});
const number = (v: unknown, max = 1e9) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;
const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
const metricKey = (k: string) =>
  /^[a-zA-Z][a-zA-Z0-9_-]{0,50}$/.test(k) && !['constructor', 'prototype', '__proto__'].includes(k);
export function validate(raw: unknown): Progress {
  const base = fresh();
  if (!record(raw) || raw.version !== 1) return base;
  if (record(raw.profile)) {
    if (typeof raw.profile.name === 'string')
      base.profile.name = raw.profile.name.trim().slice(0, 24) || 'Player One';
    if (['orbit', 'bolt', 'prism', 'wave'].includes(String(raw.profile.avatar)))
      base.profile.avatar = String(raw.profile.avatar);
  }
  if (record(raw.settings)) {
    for (const key of Object.keys(defaults) as (keyof Settings)[]) {
      const val = raw.settings[key];
      if (typeof defaults[key] === 'boolean' && typeof val === 'boolean')
        Object.assign(base.settings, { [key]: val });
    }
    for (const key of [
      'volume',
      'handSensitivity',
      'gestureSensitivity',
      'headSensitivity',
      'sessionSeconds',
    ] as const) {
      const v = raw.settings[key];
      if (number(v, key === 'sessionSeconds' ? 600 : 2))
        base.settings[key] =
          key === 'volume'
            ? Math.min(1, v as number)
            : key === 'sessionSeconds'
              ? Math.round(Math.max(15, v as number))
              : Math.max(0.5, v as number);
    }
    if (typeof raw.settings.cameraId === 'string')
      base.settings.cameraId = raw.settings.cameraId.slice(0, 256);
    if (raw.settings.input === 'camera') base.settings.input = 'camera';
    if (['auto', 'low', 'medium', 'high'].includes(String(raw.settings.quality)))
      base.settings.quality = raw.settings.quality as QualityPreference;
  }
  if (Array.isArray(raw.results))
    base.results = raw.results
      .filter(
        (r): r is Result =>
          record(r) &&
          typeof r.id === 'string' &&
          games.some((g) => g.id === r.game) &&
          number(r.score) &&
          number(r.seconds) &&
          ['easy', 'normal', 'hard'].includes(String(r.difficulty)) &&
          typeof r.at === 'string' &&
          Number.isFinite(Date.parse(r.at)) &&
          typeof r.demo === 'boolean' &&
          record(r.metrics) &&
          Object.entries(r.metrics).every(([k, v]) => metricKey(k) && number(v)),
      )
      .slice(-500);
  if (record(raw.totals))
    for (const [k, v] of Object.entries(raw.totals))
      if (number(v) && metricKey(k)) base.totals[k] = v as number;
  if (Array.isArray(raw.unlocked))
    base.unlocked = raw.unlocked.filter(
      (x): x is string => typeof x === 'string' && achievements.some((a) => a.id === x),
    );
  if (record(raw.challenges))
    for (const [k, v] of Object.entries(raw.challenges))
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && number(v)) base.challenges[k] = v as number;
  return base;
}
export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const challengePool = [
  { game: 'air-slice', metric: 'fruits', goal: 20, text: 'Slice 20 fruits' },
  { game: 'finger-shot', metric: 'enemies', goal: 12, text: 'Defeat 12 enemies' },
  { game: 'gesture-battle', metric: 'wins', goal: 3, text: 'Win 3 rounds' },
  { game: 'pose-rush', metric: 'poses', goal: 5, text: 'Match 5 poses' },
  { game: 'object-hunt', metric: 'objects', goal: 3, text: 'Find 3 objects' },
] as const;
export function daily(date = localDate()) {
  const hash = [...date].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 0);
  return { ...challengePool[hash % challengePool.length], date };
}
type Achievement = { id: string; name: string; description: string; metric: string; goal: number };
export const achievements: Achievement[] = [
  ['first', 'First move', 'Finish a game', 'sessions', 1],
  ['regular', 'Back for more', 'Finish 10 games', 'sessions', 10],
  ['veteran', 'Arcade regular', 'Finish 50 games', 'sessions', 50],
  ['fruit', 'Fruit master', 'Slice 100 fruits', 'fruits', 100],
  ['fruit-10', 'Fresh cut', 'Slice 10 fruits', 'fruits', 10],
  ['combo', 'Chain reaction', 'Slice 3 fruit in one stroke', 'maxCombo', 3],
  ['space', 'Space defender', 'Defeat 100 enemies', 'enemies', 100],
  ['space-10', 'First contact', 'Defeat 10 enemies', 'enemies', 10],
  ['pose', 'Pose champion', 'Complete 10 poses', 'poses', 10],
  ['pose-1', 'Strike a pose', 'Complete one pose', 'poses', 1],
  ['art', 'Creative mind', 'Export a drawing', 'exports', 1],
  ['art-5', 'Gallery owner', 'Export 5 drawings', 'exports', 5],
  ['gesture', 'Gesture champion', 'Win 10 rounds', 'wins', 10],
  ['gesture-1', 'Winning hand', 'Win a round', 'wins', 1],
  ['hunt', 'Found it', 'Find 3 objects', 'objects', 3],
  ['hunt-10', 'Collector', 'Find 10 objects', 'objects', 10],
  ['reflex', 'Quick reflexes', 'React within 350 milliseconds', 'quick', 1],
  ['blink', 'In a blink', 'Hit 10 reaction cues', 'reactions', 10],
  ['coins', 'Pocket change', 'Collect 25 coins', 'coins', 25],
  ['box', 'On target', 'Hit 30 targets', 'targets', 30],
  ['fly', 'Frequent flyer', 'Pass 20 flight gates', 'gates', 20],
  ['explorer', 'Explorer', 'Finish all 10 games', 'uniqueGames', 10],
  ['time', 'Time well played', 'Play for 10 minutes', 'seconds', 600],
  ['daily', 'Daily discovery', 'Complete a daily challenge', 'dailies', 1],
  ['master', 'Arcade master', 'Score 100 points in 5 different games', 'masterGames', 5],
].map(([id, name, description, metric, goal]) => ({
  id: String(id),
  name: String(name),
  description: String(description),
  metric: String(metric),
  goal: Number(goal),
}));
export function addResult(p: Progress, r: Result): Progress {
  const results = [...p.results, r].slice(-500);
  if (r.demo) return { ...p, results };
  const totals: Metrics = {
    ...p.totals,
    sessions: (p.totals.sessions || 0) + 1,
    seconds: (p.totals.seconds || 0) + r.seconds,
  };
  for (const [k, v] of Object.entries(r.metrics)) {
    if (k === 'reactionBestMs') totals[k] = Math.min(totals[k] ?? Infinity, v);
    else totals[k] = k.startsWith('max') ? Math.max(totals[k] || 0, v) : (totals[k] || 0) + v;
  }
  totals['played-' + r.game] = (totals['played-' + r.game] || 0) + 1;
  totals['best-' + r.game] = Math.max(totals['best-' + r.game] || 0, r.score);
  const difficultyBest = `best-${r.game}-${r.difficulty}`;
  totals[difficultyBest] = Math.max(totals[difficultyBest] || 0, r.score);
  totals.uniqueGames = games.filter((g) => (totals['played-' + g.id] || 0) > 0).length;
  totals.masterGames = games.filter((g) => (totals['best-' + g.id] || 0) >= 100).length;
  const challenges = { ...p.challenges };
  const day = localDate(new Date(r.at)),
    c = daily(day),
    before = challenges[day] || 0;
  if (c.game === r.game) challenges[day] = Math.min(c.goal, before + (r.metrics[c.metric] || 0));
  if (before < c.goal && (challenges[day] || 0) >= c.goal)
    totals.dailies = (totals.dailies || 0) + 1;
  return {
    ...p,
    results,
    totals,
    challenges,
    unlocked: [
      ...new Set([
        ...p.unlocked,
        ...achievements.filter((a) => (totals[a.metric] || 0) >= a.goal).map((a) => a.id),
      ]),
    ],
  };
}
// Keep the original key so the Kinecade rebrand preserves existing player progress.
export const STORAGE_KEY = 'motionarcade.v1';
function read() {
  try {
    return validate(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch {
    return fresh();
  }
}
type Store = {
  data: Progress;
  storageError: boolean;
  notice: string;
  setSettings: (s: Partial<Settings>) => void;
  profile: (name: string, avatar: string) => void;
  finish: (r: Result) => void;
  exported: () => void;
  reset: () => void;
};
export const useProgress = create<Store>((set, get) => {
  const save = (data: Progress, notice = '') => {
    let storageError = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      storageError = true;
    }
    set({ data, storageError, notice });
  };
  return {
    // First render must match public prerendered HTML. Restore after hydration.
    data: fresh(),
    storageError: false,
    notice: '',
    setSettings: (s) =>
      save(validate({ ...get().data, settings: { ...get().data.settings, ...s } })),
    profile: (name, avatar) =>
      save(validate({ ...get().data, profile: { name, avatar } }), 'Profile saved on this device.'),
    finish: (r) => {
      const previous = get().data;
      const data = addResult(previous, r);
      const earned = data.unlocked.filter((id) => !previous.unlocked.includes(id));
      save(
        data,
        earned.length
          ? `Achievement unlocked: ${achievements.find((a) => a.id === earned[0])?.name}`
          : 'Result saved on this device.',
      );
    },
    exported: () => {
      const p = get().data,
        totals: Metrics = { ...p.totals, exports: (p.totals.exports || 0) + 1 };
      save(
        {
          ...p,
          totals,
          unlocked: achievements.filter((a) => (totals[a.metric] || 0) >= a.goal).map((a) => a.id),
        },
        'Artwork exported.',
      );
    },
    reset: () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
        set({ data: fresh(), notice: 'Local data deleted.', storageError: false });
      } catch {
        set({
          notice: 'Browser blocked data deletion. Clear site data in browser settings.',
          storageError: true,
        });
      }
    },
  };
});
export function restoreProgress() {
  useProgress.setState({ data: read() });
}
export const personalBest = (
  results: Result[],
  game: GameId,
  difficulty?: Difficulty,
  totals: Metrics = {},
) =>
  Math.max(
    totals[`best-${game}${difficulty ? '-' + difficulty : ''}`] || 0,
    ...results
      .filter((r) => r.game === game && !r.demo && (!difficulty || r.difficulty === difficulty))
      .map((r) => r.score),
  );
export function challengeStreak(history: Record<string, number>, today = new Date()) {
  let count = 0;
  const d = new Date(today);
  if ((history[localDate(d)] || 0) < daily(localDate(d)).goal) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 3660; i++) {
    const key = localDate(d);
    if ((history[key] || 0) < daily(key).goal) break;
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
