import { BaseGame, text, W } from '../engine/base';
import { StableSignal } from '../engine/math';
import { atlasSprite, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input } from '../types';
export const hands = ['Rock', 'Paper', 'Scissors'];
export const gestureMap: Record<string, string> = {
  Closed_Fist: 'Rock',
  Open_Palm: 'Paper',
  Victory: 'Scissors',
};
export const winner = (player: string, computer: string) =>
  player === computer
    ? 0
    : (hands.indexOf(player) - hands.indexOf(computer) + 3) % 3 === 1
      ? 1
      : -1;
export default class GestureBattle extends BaseGame {
  stable = new StableSignal();
  opponent = hands[Math.floor(this.o.random() * 3)];
  rounds: { player: string; computer: string; result: number }[] = [];
  wins = 0;
  streak = 0;
  losses = 0;
  cooldown = 0;
  released = true;
  pending = '';
  command(name: string, value?: string) {
    if (name === 'choose' && hands.includes(value || '')) this.pending = value || '';
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.cooldown -= dt;
    if (!gestureMap[input.gesture || '']) this.released = true;
    const value = this.pending || gestureMap[input.gesture || ''] || '';
    if (this.cooldown > 0 || !this.released) this.stable.reset();
    const accepted =
      this.cooldown > 0 || !this.released
        ? null
        : this.pending
          ? value
          : this.stable.update(value, this.snapshot.elapsed);
    this.pending = '';
    if (accepted && this.cooldown <= 0 && this.released) {
      const result = winner(accepted, this.opponent);
      this.rounds.push({ player: accepted, computer: this.opponent, result });
      if (result > 0) {
        this.wins++;
        this.streak++;
        this.snapshot.metrics.maxWinStreak = Math.max(
          this.snapshot.metrics.maxWinStreak || 0,
          this.streak,
        );
        this.add(30, 'wins');
        this.burst({ x: 260, y: 280 }, '#e6bd87');
      }
      if (result < 0) {
        this.losses++;
        this.streak = 0;
        this.penalize(10, 'roundsLost');
      }
      this.snapshot.message = `${accepted} vs ${this.opponent} · ${result === 0 ? 'Draw' : result > 0 ? 'You win' : 'Computer wins'}`;
      this.opponent = hands[Math.floor(this.o.random() * 3)];
      this.cooldown = 3;
      this.released = false;
      this.stable.reset();
      const needed = this.o.mode === 'best5' ? 3 : 2;
      if (this.o.mode !== 'endless' && (this.wins >= needed || this.losses >= needed)) {
        this.metric(this.wins >= needed ? 'matchesWon' : 'matchesLost');
        this.wins = 0;
        this.losses = 0;
        this.streak = 0;
        this.snapshot.message += ' · new match begins';
      }
    }
    this.snapshot.target =
      this.cooldown > 0 ? `Next round in ${Math.ceil(this.cooldown)}` : 'Hold your gesture';
    this.snapshot.progress = input.confidence;
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const atlas = this.o.assets?.get('atlas');
    text(ctx, 'YOU', 260, 115, 22, '#a6afa5');
    text(ctx, 'COMPUTER', 700, 115, 22, '#a6afa5');
    const last = this.rounds[this.rounds.length - 1];
    const handIndex = (value?: string) => Math.max(0, hands.indexOf(value || ''));
    const reveal = Math.min(1, Math.max(0, 3 - this.cooldown) * 2);
    shadow(ctx, 260, 340, 220, 0.42);
    shadow(ctx, 700, 340, 220, 0.42);
    atlasSprite(
      ctx,
      atlas,
      last ? handIndex(last.player) : 3,
      4,
      512,
      260,
      270,
      310,
      230,
      (1 - reveal) * -0.12,
    );
    atlasSprite(
      ctx,
      atlas,
      last ? 4 + handIndex(last.computer) : 7,
      4,
      512,
      700,
      270,
      310,
      230,
      (1 - reveal) * 0.12,
    );
    if (last) {
      text(ctx, last.player, 260, 410, 20, '#e6bd87');
      text(ctx, last.computer, 700, 410, 20, '#8ed8e5');
    }
    text(ctx, `${this.wins} : ${this.losses}`, W / 2, 450, 52);
    text(ctx, this.snapshot.target || 'Choose your hand', W / 2, 510, 22, '#a6afa5');
    vignette(ctx, 0.38);
    this.rounds
      .slice(-5)
      .forEach((r, i) =>
        text(
          ctx,
          `${r.player} / ${r.computer}`,
          120 + i * 180,
          570,
          14,
          r.result > 0 ? '#4ade80' : '#a6afa5',
        ),
      );
  }
}
