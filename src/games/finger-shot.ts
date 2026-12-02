import { BaseGame, text, W, H } from '../engine/base';
import { circles, clamp, progression } from '../engine/math';
import { atlasSprite, shadow, vignette } from '../engine/rendering/SceneRenderer';
import type { Input, Point } from '../types';
import type { PixiFrame } from '../engine/rendering/PixiFrameRenderer';

type Enemy = Point & { hp: number; boss: boolean; type?: number; phase?: number };
type Explosion = Point & { life: number; size: number };

export default class FingerShot extends BaseGame {
  pixiId = 'finger-shot' as const;
  x = W / 2;
  y = H - 70;
  targetX = this.x;
  targetY = this.y;
  bullets: Point[] = [];
  enemies: Enemy[] = [];
  powerups: Point[] = [];
  explosions: Explosion[] = [];
  cooldown = 0;
  spawn = 0;
  wave = 0;
  shield = 0;
  invulnerable = 0;
  update(dt: number, input: Input) {
    if (!this.tick(dt)) return;
    this.targetX = clamp(input.point.x * W, 35, W - 35);
    this.targetY = clamp(input.point.y * H, H * 0.45, H - 30);
    this.x += (this.targetX - this.x) * Math.min(1, dt * 14);
    this.y += (this.targetY - this.y) * Math.min(1, dt * 14);
    this.cooldown -= dt;
    this.invulnerable -= dt;
    if (input.down && this.cooldown <= 0) {
      this.bullets.push({ x: this.x - 12, y: this.y - 34 }, { x: this.x + 12, y: this.y - 34 });
      this.cooldown = 0.16;
      this.o.sound('shoot');
    }
    const speed = progression(this.snapshot.elapsed, this.o.difficulty);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn = 0.65 / speed;
      this.wave++;
      const boss = this.wave % 18 === 0;
      this.enemies.push({
        x: 70 + this.o.random() * (W - 140),
        y: -70,
        hp: boss ? 18 : 1,
        boss,
        type: boss ? 3 : 1 + Math.floor(this.o.random() * 2),
        phase: this.o.random() * Math.PI * 2,
      });
    }
    for (const b of this.bullets) b.y -= 690 * dt;
    for (const e of this.enemies) {
      e.phase = (e.phase ?? 0) + dt;
      e.x += Math.sin(e.phase * 2.2) * (e.boss ? 8 : 19) * dt;
      e.y += (e.boss ? 42 : 98) * speed * dt;
      for (const b of this.bullets)
        if (e.hp > 0 && circles(b, 6, e, e.boss ? 48 : 25)) {
          b.y = -100;
          e.hp--;
          if (e.hp === 0) {
            this.add(e.boss ? 150 : 10, 'enemies');
            if (e.boss) this.metric('bosses');
            this.explosions.push({ x: e.x, y: e.y, life: 0.45, size: e.boss ? 150 : 82 });
            this.burst(e, '#f39b55');
            if (this.o.random() < 0.18) this.powerups.push({ x: e.x, y: e.y });
          }
        }
      if (
        e.hp > 0 &&
        (e.y > H + 30 || circles(e, e.boss ? 48 : 25, { x: this.x, y: this.y }, 24))
      ) {
        e.hp = 0;
        if (this.shield) this.shield--;
        else if (this.invulnerable <= 0) {
          this.penalize(10, 'enemiesMissed');
          this.invulnerable = 0.5;
        }
      }
    }
    for (const p of this.powerups) {
      p.y += 100 * dt;
      if (circles(p, 18, { x: this.x, y: this.y }, 28)) {
        this.shield = Math.min(3, this.shield + 1);
        p.y = H + 100;
        this.add(5);
      }
    }
    for (const explosion of this.explosions) explosion.life -= dt;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.bullets = this.bullets.filter((b) => b.y > -30);
    this.powerups = this.powerups.filter((p) => p.y < H + 30);
    this.explosions = this.explosions.filter((e) => e.life > 0);
    this.snapshot.message = `Wave ${Math.floor(this.wave / 6) + 1} · Shield ${this.shield}`;
  }
  render(ctx: CanvasRenderingContext2D) {
    this.background(ctx);
    const atlas = this.o.assets?.get('atlas');
    const drift = (this.snapshot.elapsed * 52) % H;
    for (let i = 0; i < 28; i++) {
      const y = (i * 83 + drift * (0.4 + (i % 3) * 0.22)) % H;
      ctx.fillStyle = `rgba(210,235,255,${0.2 + (i % 4) * 0.12})`;
      ctx.fillRect((i * 137) % W, y, 1 + (i % 2), 4 + (i % 4) * 3);
    }
    for (const e of this.enemies) {
      const size = e.boss ? 150 : 78;
      shadow(ctx, e.x, e.y + size * 0.3, size * 0.75, 0.24);
      atlasSprite(ctx, atlas, e.type ?? (e.boss ? 3 : 1), 4, 512, e.x, e.y, size, size);
      if (e.boss) {
        ctx.fillStyle = 'rgba(8,12,18,.72)';
        ctx.fillRect(e.x - 55, e.y + 58, 110, 8);
        ctx.fillStyle = '#e8614d';
        ctx.fillRect(e.x - 55, e.y + 58, (110 * e.hp) / 18, 8);
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bullets) {
      const gradient = ctx.createLinearGradient(b.x, b.y + 24, b.x, b.y - 8);
      gradient.addColorStop(0, 'rgba(72,215,255,0)');
      gradient.addColorStop(1, '#dffaff');
      ctx.fillStyle = gradient;
      ctx.shadowColor = '#45d8ff';
      ctx.shadowBlur = 13;
      ctx.fillRect(b.x - 2, b.y, 4, 30);
    }
    ctx.restore();
    for (const p of this.powerups)
      atlasSprite(ctx, atlas, 5, 4, 512, p.x, p.y, 62, 62, this.snapshot.elapsed * 1.8);
    for (const e of this.explosions)
      atlasSprite(ctx, atlas, 6, 4, 512, e.x, e.y, e.size, e.size, 0, e.life / 0.45);
    const bank = clamp((this.targetX - this.x) / 90, -0.28, 0.28);
    shadow(ctx, this.x, this.y + 40, 100, 0.35);
    atlasSprite(
      ctx,
      atlas,
      0,
      4,
      512,
      this.x,
      this.y,
      102,
      102,
      bank,
      this.invulnerable > 0 && Math.floor(this.invulnerable * 18) % 2 ? 0.35 : 1,
    );
    if (this.shield) {
      ctx.strokeStyle = '#5ce5ff';
      ctx.shadowColor = '#5ce5ff';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 53, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    vignette(ctx, 0.38);
    text(ctx, `WAVE ${Math.floor(this.wave / 6) + 1}`, 28, 36, 17, '#dcebf2', 'left');
    text(ctx, `SHIELD ${this.shield}`, W - 28, 36, 17, '#71e4ff', 'right');
  }
  renderPixi(frame: PixiFrame) {
    this.pixiBackground(frame);
    const drift = (this.snapshot.elapsed * 52) % H;
    for (let index = 0; index < 28; index++) {
      const y = (index * 83 + drift * (0.4 + (index % 3) * 0.22)) % H;
      frame.rect(
        (index * 137) % W,
        y,
        1 + (index % 2),
        4 + (index % 4) * 3,
        '#d2ebff',
        0.2 + (index % 4) * 0.12,
        'back',
      );
    }
    for (const enemy of this.enemies) {
      const size = enemy.boss ? 150 : 78;
      frame.shadow(enemy.x, enemy.y + size * 0.3, size * 0.75, 0.24);
      frame.sprite(enemy.type ?? (enemy.boss ? 3 : 1), 4, 512, enemy.x, enemy.y, size, size);
      if (enemy.boss) {
        frame.rect(enemy.x - 55, enemy.y + 58, 110, 8, '#080c12', 0.72);
        frame.rect(enemy.x - 55, enemy.y + 58, (110 * enemy.hp) / 18, 8, '#e8614d');
      }
    }
    for (const bullet of this.bullets)
      frame.line(
        { x: bullet.x, y: bullet.y + 24 },
        { x: bullet.x, y: bullet.y - 8 },
        '#dffaff',
        4,
        0.95,
        'add',
      );
    for (const powerup of this.powerups)
      frame.sprite(5, 4, 512, powerup.x, powerup.y, 62, 62, {
        rotation: this.snapshot.elapsed * 1.8,
        blend: 'add',
      });
    for (const explosion of this.explosions)
      frame.sprite(6, 4, 512, explosion.x, explosion.y, explosion.size, explosion.size, {
        alpha: explosion.life / 0.45,
        blend: 'add',
      });
    const bank = clamp((this.targetX - this.x) / 90, -0.28, 0.28);
    frame.shadow(this.x, this.y + 40, 100, 0.35);
    frame.sprite(0, 4, 512, this.x, this.y, 102, 102, {
      rotation: bank,
      alpha: this.invulnerable > 0 && Math.floor(this.invulnerable * 18) % 2 ? 0.35 : 1,
    });
    if (this.shield) frame.arc(this.x, this.y, 53, 0, Math.PI * 2, '#5ce5ff', 3);
    frame.vignette(0.38);
    frame.label(`WAVE ${Math.floor(this.wave / 6) + 1}`, 28, 36, 17, '#dcebf2', 'left');
    frame.label(`SHIELD ${this.shield}`, W - 28, 36, 17, '#71e4ff', 'right');
  }
}
