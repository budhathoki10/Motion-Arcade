import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { allRoutes, publicRoutes } from '../src/seo/metadata';

test('every public page has useful HTML, clean metadata, working links and no hydration errors', async ({
  page,
  request,
}) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const config = JSON.parse(await readFile('dist/seo-build.json', 'utf8'));
  for (const route of publicRoutes) {
    const response = await page.goto(route + '?utm_source=seo-test');
    expect(response?.status()).toBe(200);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      config.indexable ? /^(index,)/ : /^noindex/,
    );
    const canonical = page.locator('link[rel="canonical"]');
    if (config.origin) await expect(canonical).toHaveAttribute('href', config.origin + route);
    else await expect(canonical).toHaveCount(0);
    await expect(page.locator('script[data-motion-schema]')).toHaveCount(config.origin ? 1 : 0);
    for (const href of await page
      .locator('main a[href^="/"]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!)))
      expect((await request.get(href)).status()).toBe(200);
  }
  // Client navigation must also clear the previous page's canonical and graph.
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('script[data-motion-schema]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('all static pages remain usable without JavaScript and local pages carry noindex headers', async ({
  browser,
  request,
}) => {
  test.setTimeout(90000);
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    for (const route of allRoutes) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(route === '/404' ? 404 : 200);
      await expect(page.locator('main h1')).toBeVisible();
      if (!publicRoutes.includes(route))
        expect(response?.headers()['x-robots-tag']).toContain('noindex');
      if (route.startsWith('/play/'))
        await expect(page.getByRole('heading', { name: /^How to play/ })).toBeVisible();
    }
    for (const route of ['/not-a-page', '/play/unknown-game', '/models/missing.task'])
      expect((await request.get(route)).status()).toBe(404);
    for (const route of ['/games/', '/games.html', '/play/air-slice/']) {
      const response = await request.get(route, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      const destination = response.headers()['location'];
      expect((await request.get(destination, { maxRedirects: 0 })).status()).toBe(200);
    }
  } finally {
    await context.close();
  }
});

for (const width of [1280, 390])
  test(`SEO pages pass axe and have no horizontal overflow at ${width}px`, async ({ page }) => {
    test.setTimeout(180000);
    const routes =
      width === 1280
        ? allRoutes
        : ['/', '/games', '/how-it-works', '/about', '/privacy', '/play/air-slice'];
    await page.setViewportSize({ width, height: 950 });
    const results = [];
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator('main h1')).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      results.push({
        route,
        violations: result.violations,
        incomplete: result.incomplete.map((item) => item.id),
      });
      expect.soft(result.violations, `${route}: axe violations`).toEqual([]);
      expect
        .soft(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          `${route}: horizontal overflow`,
        )
        .toBe(true);
    }
    await mkdir('artifacts/seo', { recursive: true });
    await writeFile(`artifacts/seo/after-axe-${width}.json`, JSON.stringify(results, null, 2));
  });

test('public navigation needs no camera, model download or third-party request', async ({
  page,
}) => {
  const forbidden: string[] = [];
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new Error('Unexpected camera request');
    };
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (
      /\/models\/|\/wasm\//.test(url.pathname) ||
      !['127.0.0.1', 'localhost'].includes(url.hostname)
    )
      forbidden.push(url.href);
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore Games' }).click();
  await expect(page.locator('main h1')).toHaveText('Make your next move.');
  await expect(page.locator('.game-card')).toHaveCount(10);
  expect(forbidden).toEqual([]);
});

test('hydration preserves existing local progress and keyboard navigation remains available', async ({
  page,
}) => {
  await page.goto('/settings');
  await page.getByLabel('Graphics quality').selectOption('low');
  await page.goto('/');
  await page.goto('/settings');
  await expect(page.getByLabel('Graphics quality')).toHaveValue('low');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeInViewport();
});
