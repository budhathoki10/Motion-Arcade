import { installSyntheticCamera } from '../e2e/synthetic-camera.mjs';
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const output = path.join(root, 'artifacts', 'gameplay');
const thumbnails = path.join(root, 'public', 'game-assets', 'thumbnails');
const baseURL =
  process.env.KINECADE_URL || process.env.MOTION_ARCADE_URL || 'http://127.0.0.1:5173';
const allGames = [
  'air-slice',
  'face-fly',
  'finger-shot',
  'air-box',
  'pose-rush',
  'air-sketch',
  'gesture-battle',
  'head-runner',
  'object-hunt',
  'blink-battle',
];
const requestedGames = (process.env.KINECADE_GAMES ?? process.env.MOTION_ARCADE_GAMES)
  ?.split(',')
  .map((id) => id.trim());
const games = requestedGames?.length
  ? allGames.filter((id) => requestedGames.includes(id))
  : allGames;

await Promise.all([
  mkdir(path.join(output, 'desktop'), { recursive: true }),
  mkdir(path.join(output, 'mobile'), { recursive: true }),
  mkdir(thumbnails, { recursive: true }),
]);

const browser = await chromium.launch({
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});

async function startCameraGame(page) {
  await page.getByRole('button', { name: 'Enable camera' }).click();
  const calibrate = page.getByRole('button', { name: 'Calibrate neutral position' });
  await calibrate.waitFor({ timeout: 20_000 });
  await calibrate.click();
  await page.getByRole('button', { name: /Start game/ }).click();
  await page.getByRole('button', { name: /Pause game/ }).waitFor({ timeout: 12_000 });
}

async function capture(game, viewport, folder, makeThumbnail) {
  const page = await browser.newPage({
    viewport,
    permissions: ['camera'],
    colorScheme: 'dark',
  });
  await installSyntheticCamera(page);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (game === 'object-hunt') {
    await page.addInitScript(() => {
      const media = navigator.mediaDevices;
      Object.defineProperty(media, 'getUserMedia', {
        configurable: true,
        value: async () => {
          const canvas = document.createElement('canvas');
          canvas.width = 960;
          canvas.height = 600;
          const context = canvas.getContext('2d');
          const background = new Image();
          background.src = '/game-assets/air-slice/background.webp';
          await background.decode();
          context?.drawImage(background, 0, 0, canvas.width, canvas.height);
          const atlas = new Image();
          atlas.src = '/game-assets/object-hunt/atlas.webp';
          await atlas.decode();
          context?.drawImage(atlas, 0, 512, 512, 512, 360, 205, 240, 240);
          return canvas.captureStream(24);
        },
      });
    });
  }
  await page.goto(`${baseURL}/play/${game}`, { waitUntil: 'networkidle' });
  await startCameraGame(page);

  const settle =
    game === 'face-fly'
      ? 100
      : game === 'air-slice'
        ? 280
        : game === 'head-runner'
          ? 2600
          : game === 'gesture-battle'
            ? 1800
            : 900;
  await page.waitForTimeout(settle);
  const canvas = page.locator('canvas[aria-label*="game canvas"]');
  const canvasPath = path.join(output, 'desktop', `${game}.png`);
  if (folder === 'desktop') {
    await canvas.screenshot({ path: canvasPath });
    if (makeThumbnail) {
      await sharp(canvasPath)
        .resize(800, 450, { fit: 'cover', position: 'centre' })
        .webp({ quality: 82, effort: 5 })
        .toFile(path.join(thumbnails, `${game}.webp`));
    }
  }
  await page.screenshot({
    path: path.join(output, folder, folder === 'desktop' ? `${game}-page.png` : `${game}.png`),
    fullPage: true,
  });
  await page.close();
  if (errors.length) throw new Error(`${game}: ${errors.join('; ')}`);
  process.stdout.write(`Captured ${folder}/${game}\n`);
}

try {
  for (const game of games) await capture(game, { width: 1440, height: 1000 }, 'desktop', true);
} finally {
  await browser.close();
}
