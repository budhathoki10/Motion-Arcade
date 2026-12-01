import { BaseGame, text, W } from '../engine/base';
import type { Input } from '../types';
import { vignette } from '../engine/rendering/SceneRenderer';
export default class BlinkBattle extends BaseGame {
  cue = false;
  wait = 1.5 + this.o.random() * 2;
  cueTime = 0;
  cueClock = 0;
  round = 0;
  reactions: number[] = [];
  best = Infinity;
  next() {
    this.cue = false;
    this.wait = 1.5 + this.o.random() * 2.5;
    this.round++;
    if (this.round >= 10) {
      this.snapshot.message = 'Round complete. Rest your eyes before another game.';
      this.end();
    }
  }
  update(dt: number, input: Input) {
    if (!this.tick(dt, 60)) return;
    this.wait -= dt;
    let justStarted = false;
    if (this.wait <= 0 && !this.cue) {
      this.cue = true;
      justStarted = true;
      this.cueTime = this.snapshot.elapsed;
      this.cueClock = this.o.now?.() ?? this.snapshot.elapsed;
      this.o.sound('shoot');
    }
    if (this.cue && input.action && !justStarted) {
      const reaction = this.o.now
        ? (input.eventTime ?? this.o.now()) - this.cueClock
        : this.snapshot.elapsed - this.cueTime;
      if (reaction <= 0 || reaction > 2) return;
      this.reactions.push(reaction);
      this.best = Math.min(this.best, reaction);
      this.snapshot.metrics.reactionBestMs = Math.round(this.best * 1000);
      this.add(Math.max(10, Math.round(100 - reaction * 80)), 'reactions');
      if (reaction <= 0.35) this.metric('quick');
      this.snapshot.message = `${Math.round(reaction * 1000)} ms`;
      this.next();
    } else if (this.cue && this.snapshot.elapsed - this.cueTime > 2) {
      this.snapshot.message = 'Missed cue. Blink normally while waiting.';
      this.next();
    }
    this.snapshot.target = this.cue ? 'BLINK NOW' : 'Blink naturally · wait for green';
    this.snapshot.progress = this.round / 10;
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    text(ctx, `REACTION ${this.round + 1} / 10`, W / 2, 72, 20, '#a8bcc9');
    const pulse = 1 + Math.sin(this.snapshot.elapsed * 3) * 0.035;
    ctx.save();
    ctx.translate(W / 2, 280);
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 140);
    glow.addColorStop(0, this.cue ? 'rgba(126,242,163,.82)' : 'rgba(89,135,164,.35)');
    glow.addColorStop(0.5, this.cue ? 'rgba(70,197,112,.25)' : 'rgba(60,91,117,.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = this.cue ? '#8bf0a8' : '#6f91a5';
    ctx.lineWidth = 3;
    for (const r of [68, 96, 124]) {
      ctx.globalAlpha = 1 - r / 180;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    text(
      ctx,
      this.cue ? 'BLINK' : 'STANDBY',
      W / 2,
      291,
      this.cue ? 34 : 22,
      this.cue ? '#dfffe8' : '#9eb4c1',
    );
    text(ctx, this.snapshot.target || 'Get ready', W / 2, 440, 24);
    text(
      ctx,
      Number.isFinite(this.best)
        ? `Best ${Math.round(this.best * 1000)} ms`
        : 'Keep blinking normally between cues.',
      W / 2,
      520,
      18,
      '#a6afa5',
    );
    vignette(ctx, 0.34);
  }
}
