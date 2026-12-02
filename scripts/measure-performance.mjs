import { installSyntheticCamera, startCamera } from '../e2e/synthetic-camera.mjs';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const baseURL =
  process.env.KINECADE_URL || process.env.MOTION_ARCADE_URL || 'http://127.0.0.1:5173';
const games = ['air-slice', 'finger-shot', 'head-runner'];
const browser = await chromium.launch({
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
});
const results = [];

try {
  for (const game of games) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.goto(`${baseURL}/play/${game}`, { waitUntil: 'networkidle' });
    await installSyntheticCamera(page);
    await startCamera(page);
    const frames = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const samples = [];
          const canvas = document.querySelector('.canvas-wrap canvas');
          let previous = Number(canvas.dataset.lastPaint);
          let callbacks = 0;
          const step = () => {
            if (document.querySelector('.result-overlay')) {
              resolve(samples.slice(5));
              return;
            }
            const paint = Number(canvas.dataset.lastPaint);
            if (paint > previous) {
              samples.push(paint - previous);
              previous = paint;
            }
            callbacks++;
            if (callbacks >= 180) resolve(samples.slice(5));
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }),
    );
    const ordered = [...frames].sort((a, b) => a - b);
    const averageMs = frames.reduce((sum, value) => sum + value, 0) / frames.length;
    const resourceBytes = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((entry) => entry.name.includes('/game-assets/'))
        .reduce((sum, entry) => sum + entry.transferSize, 0),
    );
    results.push({
      game,
      sampleFrames: frames.length,
      averageFps: Number((1000 / averageMs).toFixed(1)),
      averageFrameMs: Number(averageMs.toFixed(2)),
      p95FrameMs: Number(ordered[Math.floor(ordered.length * 0.95)].toFixed(2)),
      framesOver20Ms: frames.filter((value) => value > 20).length,
      gameAssetTransferBytes: resourceBytes,
      environment: 'Headless Chromium, local Vite server, Auto graphics, synthetic camera session',
    });
    await page.close();
  }
} finally {
  await browser.close();
}

await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/performance.json', `${JSON.stringify(results, null, 2)}\n`);
console.log(JSON.stringify(results, null, 2));
