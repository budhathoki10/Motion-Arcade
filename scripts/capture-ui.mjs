import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch();
const routes = [
  '/',
  '/games',
  '/leaderboard',
  '/challenges',
  '/achievements',
  '/profile',
  '/settings',
  '/how-it-works',
  '/about',
  '/privacy',
  '/404',
  ...[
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
  ].map((id) => '/play/' + id),
];
await mkdir('artifacts/routes', { recursive: true });
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 950 } });
    for (const route of routes) {
      await page.goto(`http://127.0.0.1:5173${route}`);
      await page.locator('main h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      if (overflow) throw new Error(`Overflow at ${width}px: ${route}`);
      await page.screenshot({
        path: `artifacts/routes/${width}-${route.replaceAll('/', '_') || 'home'}.png`,
        fullPage: true,
      });
    }
    await page.close();
  }
  console.log(`${routes.length * 2} route screenshots captured without horizontal overflow.`);
} finally {
  await browser.close();
}
