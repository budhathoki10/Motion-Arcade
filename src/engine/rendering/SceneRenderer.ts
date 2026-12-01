import { H, W } from '../base';
import type { Point } from '../../types';

export function cover(ctx: CanvasRenderingContext2D, image?: CanvasImageSource) {
  if (image) ctx.drawImage(image, 0, 0, W, H);
}

export function atlasSprite(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource | undefined,
  index: number,
  columns: number,
  sourceSize: number,
  x: number,
  y: number,
  width: number,
  height = width,
  rotation = 0,
  alpha = 1,
) {
  if (!image) return false;
  const sx = (index % columns) * sourceSize;
  const sy = Math.floor(index / columns) * sourceSize;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(image, sx, sy, sourceSize, sourceSize, -width / 2, -height / 2, width, height);
  ctx.restore();
  return true;
}

export function shadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  opacity = 0.32,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, width / 2);
  gradient.addColorStop(0, `rgba(0,0,0,${opacity})`);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(x, y, width / 2, width / 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function vignette(ctx: CanvasRenderingContext2D, strength = 0.55) {
  const gradient = ctx.createRadialGradient(W / 2, H * 0.44, 80, W / 2, H / 2, W * 0.67);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

export function motionStreak(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  color: string,
  width: number,
) {
  const gradient = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.6, color);
  gradient.addColorStop(1, '#ffffff');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = gradient;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

export function atmosphere(ctx: CanvasRenderingContext2D, color = '185,214,222', amount = 0.14) {
  const gradient = ctx.createLinearGradient(0, H * 0.2, 0, H);
  gradient.addColorStop(0, `rgba(${color},${amount})`);
  gradient.addColorStop(0.58, `rgba(${color},${amount * 0.3})`);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}
