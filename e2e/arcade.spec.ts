import { installSyntheticCamera, startCamera } from './synthetic-camera.mjs';
import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
const gameIds = [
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
async function start(page: Page, id: string) {
  await page.goto(`/play/${id}`);
  await installSyntheticCamera(page);
  await startCamera(page);
}
test('homepage, navigation, filters, and all routes load without camera requests', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => {
        throw new Error('Unexpected camera permission request');
      },
    });
  });
  await page.goto('/');
  await expect(page).toHaveTitle(/Kinecade/);
  const headerLogo = page
    .getByRole('banner')
    .getByRole('link', { name: /kinecade.*the camera-controlled arcade/i });
  await expect(headerLogo).toBeVisible();
  await expect(headerLogo).toContainText('kinecade');
  await expect(page.locator('body')).not.toContainText(/motionarcade/i);
  await expect(page.getByRole('heading', { name: 'Your body is the controller.' })).toBeVisible();
  await page.getByRole('link', { name: 'Explore Games' }).click();
  await page.getByRole('button', { name: 'Face', exact: true }).click();
  await expect(page.locator('.game-card')).toHaveCount(3);
  await page.getByLabel('Search games').fill('blink');
  await expect(page.locator('.game-card')).toHaveCount(1);
  for (const path of [
    '/leaderboard',
    '/challenges',
    '/achievements',
    '/profile',
    '/settings',
    '/how-it-works',
    '/about',
    '/privacy',
    '/404',
  ]) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
  }
  expect(errors).toEqual([]);
});
for (const id of gameIds)
  test(`${id} has a functional setup and instructions`, async ({ page }) => {
    await page.goto(`/play/${id}`);
    await expect(page.getByRole('heading', { name: 'Your controls' })).toBeVisible();
    await expect(page.getByLabel('Difficulty')).toBeVisible();
    await expect(page.getByLabel('Session duration (seconds)')).toHaveValue('60');
    await expect(page.getByRole('button', { name: 'Enable camera' })).toBeVisible();
  });
test('session duration is user configurable and persists between games', async ({ page }) => {
  await page.goto('/play/air-slice');
  const duration = page.getByLabel('Session duration (seconds)');
  await duration.fill('75');
  await expect(duration).toHaveValue('75');
  await page.goto('/play/finger-shot');
  await expect(page.getByLabel('Session duration (seconds)')).toHaveValue('75');
  await page.reload();
  await expect(page.getByLabel('Session duration (seconds)')).toHaveValue('75');
});
test('shooting plays, pauses, resumes, ends, saves and restarts', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page, 'finger-shot');
  await page.keyboard.down(' ');
  await page.waitForTimeout(1200);
  await page.keyboard.up(' ');
  await page.getByRole('button', { name: 'Pause game' }).click();
  await expect(page.getByRole('heading', { name: 'Take a breath.' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume game' }).click();
  await page.getByRole('button', { name: 'End run' }).click();
  await expect(page.getByRole('heading', { name: "That's your move." })).toBeVisible();
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('motionarcade.v1') || '{}'),
  );
  expect(saved.results).toHaveLength(1);
  expect(saved.results[0].game).toBe('finger-shot');
  await page.getByRole('button', { name: 'Play again' }).click();
  await page.getByRole('button', { name: 'Calibrate neutral position' }).click();
  await page.getByRole('button', { name: 'Start game', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'End run' }).click();
  await page.getByRole('link', { name: 'Return to arcade' }).click();
  await page.goto('/leaderboard');
  await expect(page.getByRole('cell', { name: 'FingerShot', exact: true })).toHaveCount(2);
  expect(errors).toEqual([]);
});
test('camera-only canvas ignores pointer and keyboard gameplay', async ({ page }) => {
  await start(page, 'finger-shot');
  await expect(page.getByRole('combobox', { name: 'Input method' })).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await page.mouse.click(500, 400);
  await expect(page.getByRole('button', { name: 'Move left' })).toHaveCount(0);
});

test('profile and preferences persist, and local-data deletion is confirmed', async ({ page }) => {
  await page.goto('/profile');
  await page.getByLabel('Display name').fill('Arcade Tester');
  await page.getByRole('button', { name: 'prism avatar' }).click();
  await page.getByRole('button', { name: 'Save profile' }).click();
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue('Arcade Tester');
  await page.goto('/settings');
  await page.getByLabel('High contrast', { exact: true }).check();
  await page.getByLabel('Sound effects', { exact: true }).uncheck();
  await page.reload();
  await expect(page.getByLabel('High contrast', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Sound effects', { exact: true })).not.toBeChecked();
  await page.getByRole('button', { name: 'Delete all local data' }).click();
  await page.getByRole('button', { name: 'Keep data' }).click();
  await page.goto('/profile');
  await expect(page.getByLabel('Display name')).toHaveValue('Arcade Tester');
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Delete all local data' }).click();
  await page.getByRole('button', { name: 'Delete data', exact: true }).click();
  await page.goto('/profile');
  await expect(page.getByLabel('Display name')).toHaveValue('Player One');
});
test('drawing can export an actual PNG, undo, redo and clear', async ({ page }) => {
  await start(page, 'air-sketch');
  const box = (await page.locator('.canvas-wrap canvas').boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 180, { steps: 15 });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.getByRole('button', { name: 'Redo', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save PNG' }).click();
  expect((await download).suggestedFilename()).toBe('kinecade-art.png');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('motionarcade.v1')!).totals.exports),
  ).toBe(1);
});
test('camera denial exposes retry without alternative input', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('denied', 'NotAllowedError');
    };
  });
  await page.goto('/play/face-fly');

  await page.getByRole('button', { name: 'Enable camera' }).click();
  await expect(page.getByRole('alert')).toContainText('permission was denied');
  await expect(page.getByRole('button', { name: 'Retry camera' })).toBeVisible();
});
test('mobile layouts and navigation work at representative widths', async ({ page }) => {
  for (const width of [375, 390, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Your body is the controller.' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.screenshot({ path: `test-results/home-${width}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page
    .getByRole('navigation', { name: 'Main navigation', exact: true })
    .getByRole('link', { name: 'Games', exact: true })
    .click();
  await expect(page.locator('.game-card')).toHaveCount(10);
  await start(page, 'head-runner');
  await expect(page.getByRole('button', { name: 'Move left', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pause game' }).click();
  await page.screenshot({ path: 'test-results/mobile-paused.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

for (const id of gameIds)
  test(`${id} keeps mobile camera play immersive, undistorted and fully actionable`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await installSyntheticCamera(page);
    await page.goto(`/play/${id}`);
    await page.getByLabel('Session duration (seconds)').fill('30');
    await startCamera(page);
    const gamePage = page.locator('.game-page');
    await expect(gamePage).toHaveClass(/phase-running/);
    await expect(gamePage).toHaveClass(/game-page-immersive/);
    const geometry = await page.locator('.canvas-wrap').evaluate((element) => {
      const box = element.getBoundingClientRect();
      return {
        ratio: box.width / box.height,
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(geometry.ratio).toBeCloseTo(1.6, 1);
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewportWidth);
    expect(geometry.top).toBeGreaterThanOrEqual(0);
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewportHeight);
    expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.viewportWidth);
    const preview = page.locator('.camera-panel.camera-live');
    await expect(preview).toBeVisible();
    await expect(preview.getByText('You · live')).toBeVisible();
    const previewGeometry = await preview.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return {
        width: box.width,
        height: box.height,
        left: box.left,
        right: box.right,
        top: box.top,
        bottom: box.bottom,
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        headingBottom: document.querySelector('.game-heading')!.getBoundingClientRect().bottom,
        statusTop: document.querySelector('.game-status')!.getBoundingClientRect().top,
        toolbarTop: document.querySelector('.in-game-toolbar')!.getBoundingClientRect().top,
      };
    });
    expect(previewGeometry.width).toBeGreaterThanOrEqual(104);
    expect(previewGeometry.height).toBeGreaterThanOrEqual(78);
    expect(previewGeometry.left).toBeGreaterThanOrEqual(0);
    expect(previewGeometry.right).toBeLessThanOrEqual(previewGeometry.viewportWidth);
    expect(previewGeometry.top).toBeGreaterThanOrEqual(0);
    expect(previewGeometry.bottom).toBeLessThanOrEqual(previewGeometry.viewportHeight);
    expect(previewGeometry.top).toBeGreaterThanOrEqual(previewGeometry.headingBottom - 1);
    expect(previewGeometry.bottom).toBeLessThanOrEqual(previewGeometry.statusTop);
    expect(previewGeometry.bottom).toBeLessThanOrEqual(previewGeometry.toolbarTop);
    await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible();
    await page.getByRole('button', { name: 'Pause game' }).click();
    await expect(gamePage).toHaveClass(/phase-paused/);
    await expect(page.getByRole('button', { name: 'Resume game' })).toBeVisible();
    await page.getByRole('button', { name: 'Resume game' }).click();
    await page.getByRole('button', { name: 'End run' }).click();
    await expect(gamePage).toHaveClass(/phase-over/);
    await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  });

test('mobile gameplay keeps the live self-view visible when setup preview is disabled', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/settings');
  await page.getByLabel('Show camera preview').uncheck();
  await installSyntheticCamera(page);
  await page.goto('/play/head-runner');

  await expect(page.locator('.camera-panel')).toHaveClass(/preview-hidden/);
  await startCamera(page);

  const preview = page.locator('.camera-panel.camera-live');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveClass(/preview-hidden/);
  await expect(preview.getByText('You · live')).toBeVisible();
});

test('mobile landscape and narrow immersive play keep sketch tools and toolbar clear of overlaps', async ({
  page,
}) => {
  await installSyntheticCamera(page);

  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto('/play/air-sketch');
  await startCamera(page);
  const sketchBoxes = await page.evaluate(() => {
    const rect = (selector: string) => {
      const box = document.querySelector(selector)!.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, left: box.left, right: box.right };
    };
    return {
      heading: rect('.game-heading'),
      canvas: rect('.canvas-wrap'),
      tools: rect('.sketch-tools'),
      toolbar: rect('.in-game-toolbar'),
      status: rect('.game-status'),
      scrollWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
    };
  });
  expect(sketchBoxes.scrollWidth).toBeLessThanOrEqual(sketchBoxes.viewportWidth);
  expect(sketchBoxes.canvas.top).toBeGreaterThanOrEqual(sketchBoxes.heading.bottom - 1);
  expect(sketchBoxes.tools.top).toBeGreaterThanOrEqual(sketchBoxes.canvas.bottom - 1);
  expect(sketchBoxes.toolbar.top).toBeGreaterThanOrEqual(sketchBoxes.tools.bottom - 1);
  expect(sketchBoxes.status.top).toBeGreaterThanOrEqual(sketchBoxes.tools.bottom - 1);
  expect(sketchBoxes.toolbar.bottom).toBeLessThanOrEqual(sketchBoxes.viewportHeight);

  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/play/object-hunt');
  await startCamera(page);
  const huntToolbar = await page.locator('.in-game-toolbar').evaluate((element) => {
    const box = element.getBoundingClientRect();
    const buttons = [...element.querySelectorAll('button')].map((button) => {
      const r = button.getBoundingClientRect();
      return { left: r.left, right: r.right, height: r.height };
    });
    return {
      left: box.left,
      right: box.right,
      bottom: box.bottom,
      viewportWidth: innerWidth,
      viewportHeight: innerHeight,
      buttons,
    };
  });
  expect(huntToolbar.left).toBeGreaterThanOrEqual(0);
  expect(huntToolbar.right).toBeLessThanOrEqual(huntToolbar.viewportWidth);
  expect(huntToolbar.bottom).toBeLessThanOrEqual(huntToolbar.viewportHeight);
  expect(huntToolbar.buttons).toHaveLength(3);
  for (const button of huntToolbar.buttons) {
    expect(button.left).toBeGreaterThanOrEqual(0);
    expect(button.right).toBeLessThanOrEqual(huntToolbar.viewportWidth);
    expect(button.height).toBeGreaterThanOrEqual(44);
  }

  await page.setViewportSize({ width: 667, height: 375 });
  await page.getByRole('button', { name: 'Pause game' }).click();
  await expect(page.getByRole('button', { name: 'Resume game' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume game' }).click();
  await page.getByRole('button', { name: 'End run' }).click();
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();

  await page.setViewportSize({ width: 320, height: 568 });
  for (const path of [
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
  ]) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 414, height: 896 },
  { width: 667, height: 375 },
  { width: 768, height: 500 },
])
  test(`game setup survives ${viewport.width}x${viewport.height} mobile viewport`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const id of gameIds) {
      await page.goto(`/play/${id}`);
      await expect(page.getByRole('button', { name: 'Enable camera' })).toBeVisible();
      await expect(page.getByLabel('Session duration (seconds)')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
  });
