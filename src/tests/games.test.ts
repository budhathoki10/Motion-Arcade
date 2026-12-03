import { describe, it, expect } from 'vitest';
import { createGame } from '../games/registry';
import { games } from '../data/games';
import { neutralInput } from '../types';
import type { GameOptions } from '../types';
import AirSlice from '../games/air-slice';
import FaceFly from '../games/face-fly';
import FingerShot from '../games/finger-shot';
import AirBox from '../games/air-box';
import PoseRush, { poses } from '../games/pose-rush';
import AirSketch, { shapeScore, shapes, drawingScore } from '../games/air-sketch';
import GestureBattle, { winner } from '../games/gesture-battle';
import HeadRunner from '../games/head-runner';
import ObjectHunt from '../games/object-hunt';
import BlinkBattle from '../games/blink-battle';
const options: GameOptions = {
  difficulty: 'normal',
  mode: 'standard',
  durationSeconds: 60,
  lowMovement: false,
  reducedMotion: true,
  quality: 'low',
  sound: () => {},
  random: () => 0.5,
};
describe('ten playable modules', () => {
  it('counts a fast reach crossing an Air Box target once and clears the path after loss', () => {
    const g = new AirBox(options);
    g.spawn = 100;
    g.targets = [{ x: 480, y: 300, ttl: 2, gold: false }];
    g.last = { x: 0.2, y: 0.5 };
    const input = { ...neutralInput(), point: { x: 0.8, y: 0.5 }, velocity: 2 };
    g.update(1 / 60, input);
    expect(g.snapshot.metrics.targets).toBe(1);
    g.update(1 / 60, input);
    expect(g.snapshot.metrics.targets).toBe(1);
    g.targets = [{ x: 480, y: 300, ttl: 2, gold: false }];
    g.resetInput();
    g.update(1 / 60, { ...input, point: { x: 0.2, y: 0.5 } });
    expect(g.snapshot.metrics.targets).toBe(1);
  });
  it('does not score erased artwork or invent connections between separate drawing strokes', () => {
    const target = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    const paint = { points: target, color: 'white', size: 6, style: 'solid' };
    expect(drawingScore([paint], target)).toBe(100);
    expect(drawingScore([paint, { ...paint, style: 'eraser', size: 30 }], target)).toBe(0);
    expect(
      drawingScore(
        [
          { ...paint, points: [target[0]] },
          { ...paint, points: [target[1]] },
        ],
        target,
      ),
    ).toBe(0);
  });
  for (const g of games)
    it(`${g.name} initializes and advances its own lifecycle`, async () => {
      const game = await createGame(g.id, options);
      expect(game.snapshot.score).toBe(0);
      game.update(0.016, neutralInput());
      expect(game.snapshot.elapsed).toBeGreaterThan(0);
      expect(game.snapshot.over).toBe(false);
    });
  it('uses the selected duration as the end condition for every game', async () => {
    for (const definition of games) {
      const game = await createGame(definition.id, { ...options, durationSeconds: 15 });
      for (let frame = 0; frame < 301 && !game.snapshot.over; frame++)
        game.update(0.05, neutralInput());
      expect(game.snapshot.elapsed, definition.name).toBe(15);
      expect(game.snapshot.over, definition.name).toBe(true);
      game.dispose?.();
    }
  });
  it('slices by swept segment and removes fruit after one award', () => {
    const g = new AirSlice(options),
      i = neutralInput();
    g.spawn = 100;
    g.fruits = [{ x: 400, y: 300, vx: 0, vy: 0, r: 25, bomb: false, color: 'red' }];
    g.previous = { x: 350, y: 300 };
    i.point = { x: 450 / 960, y: 0.5 };
    i.down = true;
    g.update(0.01, i);
    expect(g.snapshot.score).toBe(10);
    g.update(0.01, i);
    expect(g.snapshot.score).toBe(10);
    expect(g.fruits).toHaveLength(0);
  });
  it('records missed fruit without ending the timed AirSlice session', () => {
    const g = new AirSlice(options);
    g.spawn = 100;
    g.snapshot.score = 25;
    g.fruits = [{ x: 400, y: 700, vx: 0, vy: 0, r: 25, bomb: false, color: 'red' }];
    g.update(0.01, neutralInput());
    expect(g.snapshot.metrics.missedFruits).toBe(1);
    expect(g.snapshot.score).toBe(20);
    expect(g.snapshot.over).toBe(false);
  });
  it('uses continuous mouth state for lift and keeps contacts non-fatal', () => {
    const g = new FaceFly(options),
      i = neutralInput();
    i.down = true;
    for (let frame = 0; frame < 10; frame++) g.update(0.016, i);
    expect(g.vy).toBeLessThan(0);
    g.y = -50;
    i.down = false;
    g.update(0.016, i);
    expect(g.snapshot.over).toBe(false);
    expect(g.snapshot.metrics.boundaryContacts).toBe(1);
  });
  it('shoots with cooldown and clears dead or offscreen projectiles', () => {
    const g = new FingerShot(options),
      i = neutralInput();
    i.down = true;
    g.update(0.01, i);
    g.update(0.01, i);
    expect(g.bullets).toHaveLength(2);
    g.bullets = [{ x: 100, y: 100 }];
    g.enemies = [{ x: 100, y: 100, hp: 1, boss: false }];
    i.down = false;
    g.update(0.001, i);
    expect(g.snapshot.metrics.enemies).toBe(1);
    expect(g.enemies).toHaveLength(0);
  });
  it('counts escaped enemies as a non-fatal FingerShot penalty', () => {
    const g = new FingerShot(options);
    g.spawn = 100;
    g.snapshot.score = 25;
    g.enemies = [{ x: 100, y: 640, hp: 1, boss: false }];
    g.update(0.01, neutralInput());
    expect(g.snapshot.metrics.enemiesMissed).toBe(1);
    expect(g.snapshot.score).toBe(15);
    expect(g.snapshot.over).toBe(false);
  });
  it('targets score once per reach and the 60-second box timer ends', () => {
    const g = new AirBox(options),
      i = neutralInput();
    g.targets = [{ x: 480, y: 300, ttl: 2, gold: false }];
    g.spawn = 100;
    i.down = true;
    g.update(0.016, i);
    expect(g.snapshot.metrics.targets).toBe(1);
    g.update(0.016, i);
    expect(g.snapshot.metrics.targets).toBe(1);
    g.snapshot.elapsed = 60;
    g.update(0.016, i);
    expect(g.snapshot.over).toBe(true);
  });
  it('deducts points for an expired AirBox target without ending the session', () => {
    const g = new AirBox(options);
    g.spawn = 100;
    g.snapshot.score = 20;
    g.targets = [{ x: 100, y: 100, ttl: 0.001, gold: false }];
    g.update(0.01, neutralInput());
    expect(g.snapshot.score).toBe(15);
    expect(g.snapshot.metrics.missedTargets).toBe(1);
    expect(g.snapshot.over).toBe(false);
  });
  it('holds safe poses and supplies 12 targets', () => {
    const g = new PoseRush({ ...options, mode: 'demo' });
    expect(poses).toHaveLength(12);
    for (let i = 0; i < 80; i++) g.update(0.05, neutralInput());
    expect(g.snapshot.metrics.poses).toBe(1);
  });
  it('allows all 12 demonstration targets to be reached, including elbow angles', () => {
    const g = new PoseRush({ ...options, mode: 'demo', lowMovement: true });
    for (let n = 0; n < 12; n++) {
      const target = g.target.arms;
      ['left', 'right', 'left-elbow', 'right-elbow'].forEach((key, i) =>
        g.command(key, String(target[i])),
      );
      for (let frame = 0; frame < 62; frame++) g.update(0.05, neutralInput());
    }
    expect(g.snapshot.metrics.poses).toBe(12);
    expect(g.snapshot.over).toBe(false);
  });
  it('moves to the next PoseRush pose with a non-fatal timeout penalty', () => {
    const g = new PoseRush(options);
    g.snapshot.score = 25;
    g.prepare = 0;
    g.attempt = 0.01;
    g.update(0.02, neutralInput());
    expect(g.index).toBe(1);
    expect(g.snapshot.score).toBe(15);
    expect(g.snapshot.metrics.missedPoses).toBe(1);
    expect(g.snapshot.over).toBe(false);
  });
  it('draws separate strokes, supports undo/redo/eraser, and scores geometry', () => {
    const g = new AirSketch(options),
      i = neutralInput();
    i.down = true;
    g.update(0.01, i);
    i.point = { x: 0.6, y: 0.6 };
    g.update(0.01, i);
    i.down = false;
    g.update(0.01, i);
    expect(g.strokes).toHaveLength(1);
    g.command('undo');
    expect(g.strokes).toHaveLength(0);
    g.command('redo');
    expect(g.strokes).toHaveLength(1);
    g.command('style', 'eraser');
    expect(g.style).toBe('eraser');
    expect(shapeScore(shapes.star, shapes.star)).toBe(100);
    expect(shapeScore([], shapes.star)).toBe(0);
  });
  it('preselects opponent and resolves best-of-three without duplicate rounds', () => {
    expect(winner('Rock', 'Scissors')).toBe(1);
    expect(winner('Rock', 'Paper')).toBe(-1);
    const g = new GestureBattle({ ...options, random: () => 0 }),
      i = neutralInput();
    expect(g.opponent).toBe('Rock');
    g.command('choose', 'Paper');
    g.update(0.01, i);
    expect(g.snapshot.metrics.wins).toBe(1);
    g.update(0.01, i);
    expect(g.rounds).toHaveLength(1);
    g.update(3, i);
    g.command('choose', 'Paper');
    g.update(0.01, i);
    expect(g.snapshot.over).toBe(false);
    expect(g.snapshot.metrics.matchesWon).toBe(1);
  });
  it('deducts points for a lost GestureBattle round without ending the session', () => {
    const g = new GestureBattle({ ...options, random: () => 0 });
    g.snapshot.score = 20;
    g.command('choose', 'Scissors');
    g.update(0.01, neutralInput());
    expect(g.snapshot.score).toBe(10);
    expect(g.snapshot.metrics.roundsLost).toBe(1);
    expect(g.snapshot.over).toBe(false);
  });
  it('runner generates a reachable safe lane and collects coins only there', () => {
    const g = new HeadRunner(options);
    g.update(1.3, neutralInput());
    expect(Math.abs(g.rows[0].safe - 1)).toBeLessThanOrEqual(1);
    g.rows = [{ y: 489, safe: 1, coin: 1, taken: false, passed: false }];
    g.update(0.02, neutralInput());
    expect(g.snapshot.metrics.coins).toBe(1);
  });
  it('rearms real gesture rounds after a relaxed hand and waits through the inter-round countdown', () => {
    const g = new GestureBattle({ ...options, mode: 'endless', random: () => 0 }),
      i = neutralInput();
    i.gesture = 'Open_Palm';
    for (let f = 0; f < 12; f++) g.update(0.05, i);
    expect(g.rounds).toHaveLength(1);
    for (let f = 0; f < 70; f++) g.update(0.05, i);
    expect(g.rounds).toHaveLength(1);
    i.gesture = 'None';
    g.update(0.05, i);
    i.gesture = 'Victory';
    for (let f = 0; f < 12; f++) g.update(0.05, i);
    expect(g.rounds).toHaveLength(2);
  });
  it('requires a supported object with sustained confidence, not a one-frame guess', () => {
    const g = new ObjectHunt(options),
      i = neutralInput();
    i.objects = [{ label: g.target, score: 0.95 }];
    g.update(0.1, i);
    expect(g.snapshot.score).toBe(0);
    for (let n = 0; n < 8; n++) g.update(0.1, i);
    expect(g.snapshot.metrics.objects).toBe(1);
    g.command('skip');
    const old = g.target;
    g.update(0.1, neutralInput());
    expect(g.target).not.toBe(old);
  });
  it('deducts points for an ObjectHunt timeout and continues with another target', () => {
    const g = new ObjectHunt(options);
    const old = g.target;
    g.snapshot.score = 20;
    g.remaining = 0;
    g.update(0.01, neutralInput());
    expect(g.snapshot.score).toBe(10);
    expect(g.snapshot.metrics.missedObjects).toBe(1);
    expect(g.target).not.toBe(old);
    expect(g.snapshot.over).toBe(false);
  });
  it('measures reaction time only after a cue, then offers a short round', () => {
    const g = new BlinkBattle(options),
      i = neutralInput();
    i.action = true;
    g.update(0.01, i);
    expect(g.snapshot.score).toBe(0);
    i.action = false;
    g.wait = 0;
    g.update(0.01, i);
    expect(g.cue).toBe(true);
    i.action = true;
    g.update(0.2, i);
    expect(g.snapshot.metrics.quick).toBe(1);
    expect(g.best).toBeCloseTo(0.2);
    expect(g.round).toBe(1);
  });
  it('deducts points for a missed BlinkBattle cue without ending the session', () => {
    const g = new BlinkBattle(options);
    g.snapshot.score = 20;
    g.cue = true;
    g.cueTime = 0;
    g.snapshot.elapsed = 2.1;
    g.update(0.01, neutralInput());
    expect(g.snapshot.score).toBe(10);
    expect(g.snapshot.metrics.missedCues).toBe(1);
    expect(g.snapshot.over).toBe(false);
  });
  it('measures real reaction events using their capture time and ignores pre-cue events', () => {
    let clock = 10;
    const g = new BlinkBattle({ ...options, now: () => clock }),
      i = neutralInput();
    g.wait = 0;
    g.update(0.01, i);
    i.action = true;
    i.eventTime = 9.9;
    clock = 10.2;
    g.update(0.01, i);
    expect(g.snapshot.metrics.reactions).toBeUndefined();
    i.eventTime = 10.25;
    clock = 10.3;
    g.update(0.01, i);
    expect(g.best).toBeCloseTo(0.25);
    expect(g.snapshot.metrics.reactionBestMs).toBe(250);
  });
});
