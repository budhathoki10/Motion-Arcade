import { test, expect } from '@playwright/test';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { siteOrigin } from '../src/seo/metadata';
test('static routes, no-JavaScript content, headers and discovery assets are correct', async ({
  browser,
  request,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const [route, title] of [
    ['/', 'Your body is the controller.'],
    ['/games', 'Make your next move.'],
    ['/play/air-slice', 'AirSlice'],
    ['/how-it-works', 'A camera. A few landmarks. Your move.'],
  ]) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /(?:social\.png|\/social\/games\/air-slice\.png)$/,
    );
  }
  const missing = await request.get('/a-page-that-does-not-exist');
  expect(missing.status()).toBe(404);
  const missingModel = await request.get('/models/not-present.task');
  expect(missingModel.status()).toBe(404);
  const privacy = await request.get('/privacy');
  expect(privacy.headers()['permissions-policy']).toContain('microphone=()');
  const robots = await (await request.get('/robots.txt')).text(),
    sitemap = await (await request.get('/sitemap.xml')).text();
  const build = JSON.parse(await readFile('dist/seo-build.json', 'utf8'));
  const configured = siteOrigin(build.origin || '');
  if (!build.indexable) {
    expect(robots).toContain('Disallow: /');
    expect(sitemap).not.toContain('<loc>');
  } else {
    expect(sitemap).toContain(configured);
    expect(sitemap).not.toMatch(/\/profile|\/settings/);
  }
  const manifest = await (await request.get('/site.webmanifest')).json();
  expect(manifest.icons).toHaveLength(2);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).status()).toBe(200);
  const png = await readFile('dist/social.png');
  expect(png.readUInt32BE(16)).toBe(1200);
  expect(png.readUInt32BE(20)).toBe(630);
  expect(
    await page.evaluate(() => document.querySelectorAll('script[data-motion-schema]').length),
  ).toBe(configured ? 1 : 0);
  await context.close();
});
test('production build supports deep links, real camera models and worker under security headers', async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/__test-portrait.jpg', (route) =>
    route.fulfill({ path: path.resolve('e2e/fixtures/portrait.jpg'), contentType: 'image/jpeg' }),
  );
  await page.addInitScript(() => {
    const state = window as unknown as { csp: string[] };
    state.csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      state.csp.push(e.violatedDirective + ' ' + e.blockedURI),
    );
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d')!,
        image = new Image();
      image.src = '/__test-portrait.jpg';
      await image.decode();
      ctx.fillStyle = 'black';
      ctx.fillRect(0, 0, 640, 480);
      const width = (image.width / image.height) * 480;
      ctx.drawImage(image, (640 - width) / 2, 0, width, 480);
      return canvas.captureStream(15);
    };
  });
  const response = await page.goto('/play/head-runner');
  expect(response?.headers()['content-security-policy']).toContain("'wasm-unsafe-eval'");
  await expect(page.getByRole('heading', { name: 'HeadRunner', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Enable camera' }).click();
  await expect(page.getByRole('button', { name: 'Calibrate neutral position' })).toBeEnabled({
    timeout: 40000,
  });
  await expect(page.locator('.game-status')).toHaveAttribute(
    'title',
    'Camera active · worker inference',
  );
  await page.screenshot({ path: 'artifacts/production-camera-calibration.png', fullPage: true });
  await page.getByRole('button', { name: 'Calibrate neutral position' }).click();
  await page.getByRole('button', { name: 'Start game', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'End run' }).click();
  await expect(page.getByRole('heading', { name: "That's your move." })).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { csp: string[] }).csp)).toEqual([]);
  await page.goto('/games');
  await expect(page.locator('.game-card')).toHaveCount(10);
  await page.goto('/play/air-sketch');
  await expect(page.getByRole('button', { name: 'Enable camera' })).toBeVisible();
  await page.screenshot({ path: 'artifacts/production-drawing.png', fullPage: true });
});
