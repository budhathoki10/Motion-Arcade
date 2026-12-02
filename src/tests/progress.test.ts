import { describe, it, expect } from 'vitest';
import {
  fresh,
  validate,
  addResult,
  achievements,
  daily,
  localDate,
  personalBest,
  challengeStreak,
  useProgress,
  STORAGE_KEY,
  restoreProgress,
} from '../store/progress';
import type { Result } from '../store/progress';
const result = (patch: Partial<Result> = {}): Result => ({
  id: 'r1',
  game: 'air-slice',
  score: 100,
  difficulty: 'normal',
  seconds: 30,
  at: new Date().toISOString(),
  metrics: { fruits: 10 },
  demo: false,
  ...patch,
});
describe('validated local progress', () => {
  it('restores existing progress after the public hydration snapshot', () => {
    const saved = { ...fresh(), profile: { name: 'Existing player', avatar: 'orbit' } };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    useProgress.setState({ data: fresh() });
    expect(useProgress.getState().data.profile.name).toBe('Player One');
    restoreProgress();
    expect(useProgress.getState().data.profile.name).toBe('Existing player');
    localStorage.removeItem(STORAGE_KEY);
  });
  it('keeps the existing player storage key after the Kinecade rename', () => {
    expect(STORAGE_KEY).toBe('motionarcade.v1');
  });
  it('retains lifetime personal bests after the 500-run history rolls over', () => {
    let p = addResult(fresh(), result({ score: 999 }));
    for (let i = 0; i < 501; i++) p = addResult(p, result({ id: String(i), score: 1 }));
    expect(p.results).toHaveLength(500);
    expect(personalBest(p.results, 'air-slice', 'normal', p.totals)).toBe(999);
    expect(p.totals.sessions).toBe(502);
    expect(p.unlocked).toContain('veteran');
  });
  it('recovers corrupt and unversioned storage safely', () => {
    expect(validate(null)).toEqual(fresh());
    expect(validate({ version: 2 })).toEqual(fresh());
    expect(
      validate({
        version: 1,
        results: [{ score: 'oops' }],
        totals: { fruits: Infinity },
        settings: { volume: -1 },
      }),
    ).toEqual(fresh());
  });
  it('bounds settings and profile names without discarding valid preferences', () => {
    const p = validate({
      ...fresh(),
      settings: { volume: 1.9, quality: 'low', sound: false, headSensitivity: 0.1 },
      profile: { name: 'a'.repeat(100), avatar: 'bolt' },
    });
    expect(p.profile.name).toHaveLength(24);
    expect(p.settings.volume).toBe(1);
    expect(p.settings.headSensitivity).toBe(0.5);
    expect(p.settings.sound).toBe(false);
  });
  it('records results, unlocks milestones, and separates demos', () => {
    const p = addResult(fresh(), result({ metrics: { fruits: 100, maxCombo: 3 } }));
    expect(p.unlocked).toContain('first');
    expect(p.unlocked).toContain('fruit');
    expect(p.unlocked).toContain('combo');
    expect(achievements.length).toBeGreaterThanOrEqual(20);
    const demo = addResult(p, result({ demo: true, metrics: { poses: 100 } }));
    expect(demo.totals.poses).toBeUndefined();
    expect(demo.results).toHaveLength(2);
    expect(personalBest(demo.results, 'air-slice')).toBe(100);
  });
  it('filters personal best by difficulty and ignores demonstration scores', () => {
    const results = [
      result(),
      result({ difficulty: 'hard', score: 200 }),
      result({ demo: true, score: 999 }),
    ];
    expect(personalBest(results, 'air-slice', 'normal')).toBe(100);
    expect(personalBest(results, 'air-slice')).toBe(200);
  });
  it('persists settings and profile, then deletes only the app key', () => {
    localStorage.setItem('unrelated', 'keep');
    useProgress.getState().setSettings({ sound: false });
    useProgress.getState().profile('Kushal', 'prism');
    expect(validate(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).profile.name).toBe('Kushal');
    expect(useProgress.getState().data.settings.sound).toBe(false);
    useProgress.getState().reset();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(null);
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });
  it('handles unavailable storage without crashing', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException('denied');
    };
    useProgress.getState().setSettings({ sound: false });
    expect(useProgress.getState().storageError).toBe(true);
    Storage.prototype.setItem = original;
    useProgress.getState().reset();
  });
});
describe('daily challenges', () => {
  it('is deterministic per local date and produces a supported game', () => {
    expect(daily('2026-12-01')).toEqual(daily('2026-12-01'));
    expect(localDate(new Date(2026, 11, 1, 23, 59))).toBe('2026-12-01');
    expect(
      new Set(
        Array.from(
          { length: 20 },
          (_, i) => daily(`2026-12-${String(i + 1).padStart(2, '0')}`).game,
        ),
      ).size,
    ).toBe(5);
  });
  it('updates only matching real gameplay and counts completion once', () => {
    const day = localDate(),
      c = daily(day);
    const r = result({
      game: c.game,
      metrics: { [c.metric]: c.goal },
      at: new Date().toISOString(),
    });
    const p = addResult(fresh(), r);
    expect(p.challenges[day]).toBe(c.goal);
    expect(p.unlocked).toContain('daily');
    const twice = addResult(p, r);
    expect(twice.totals.dailies).toBe(1);
    expect(addResult(fresh(), { ...r, demo: true }).challenges).toEqual({});
  });
  it('keeps date histories separate and calculates consecutive completed days', () => {
    const history = {
      '2026-11-30': daily('2026-11-30').goal,
      '2026-12-01': daily('2026-12-01').goal,
    };
    expect(challengeStreak(history, new Date(2026, 11, 1))).toBe(2);
    expect(challengeStreak(history, new Date(2026, 11, 2))).toBe(2);
    expect(challengeStreak(history, new Date(2026, 11, 3))).toBe(0);
  });
});
