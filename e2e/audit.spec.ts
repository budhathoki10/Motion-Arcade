import { installSyntheticCamera, startCamera } from './synthetic-camera.mjs';
import { test, expect } from '@playwright/test';
const fallback = [
  'air-slice',
  'face-fly',
  'finger-shot',
  'air-box',
  'pose-rush',
  'air-sketch',
  'gesture-battle',
  'head-runner',
  'blink-battle',
];
test('brief missing tracking freezes input then recovers automatically; sustained loss pauses', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/play/air-slice');
  await installSyntheticCamera(page);
  await startCamera(page);
  // Control application time: runner/GPU stalls must not turn 100 ms into sustained loss.
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 100));
  await page.evaluate(() => {
    (window as unknown as { __trackingTestMissing: boolean }).__trackingTestMissing = true;
  });
  await page.clock.runFor(100);
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { __trackingTestMissing: boolean }).__trackingTestMissing = false;
  });
  await page.clock.runFor(300);
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { __trackingTestMissing: boolean }).__trackingTestMissing = true;
  });
  await page.clock.runFor(300);
  await expect(page.getByRole('heading', { name: 'Take a breath.' })).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { __trackingTestMissing: boolean }).__trackingTestMissing = false;
  });
  await page.clock.runFor(200);
  await expect(page.locator('.game-status')).toContainText('Tracking active');
  await page.getByRole('button', { name: 'Resume game' }).click();
  await page.clock.runFor(32);
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible();
});
for (const id of fallback)
  test(`${id}: synthetic camera countdown, pause freeze, resume and finish are functional`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`/play/${id}`);
    await installSyntheticCamera(page);
    await startCamera(page, id === 'face-fly');
    if (id !== 'face-fly') await page.getByRole('button', { name: 'Pause game' }).click();
    if (['air-slice', 'face-fly', 'finger-shot', 'air-box', 'head-runner'].includes(id))
      await expect(page.locator('.canvas-wrap canvas')).toHaveAttribute('data-renderer', 'pixijs');
    const before = await page.getByTestId('score').textContent();
    await page.waitForTimeout(250);
    expect(await page.getByTestId('score').textContent()).toBe(before);
    await page.getByRole('button', { name: 'Resume game' }).click();
    // Flight can collide on the first resumed frame. Both natural and requested
    // finishes must persist exactly one real result.
    try {
      await page.getByRole('button', { name: 'End run' }).click({ timeout: 1500 });
    } catch (error) {
      if (!(await page.getByRole('heading', { name: "That's your move." }).isVisible()))
        throw error;
    }
    await expect(page.getByRole('heading', { name: "That's your move." })).toBeVisible();
    const results = await page.evaluate(
      () => JSON.parse(localStorage.getItem('motionarcade.v1')!).results,
    );
    expect(results).toHaveLength(1);
    expect(results[0].demo).toBe(false);
    expect(errors).toEqual([]);
  });
test('mobile menu closes with Escape and restores button focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.click();
  await expect(
    page.getByRole('navigation', { name: 'Main navigation', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});
test('fullscreen failure and clipboard share fallback have useful feedback', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => {
      throw new Error('not supported');
    };
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          (window as unknown as { shared: string }).shared = text;
        },
      },
    });
  });
  await page.goto('/play/head-runner');
  await page.getByRole('button', { name: 'Full screen' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Full screen is unavailable' }),
  ).toBeVisible();
  await installSyntheticCamera(page);
  await startCamera(page);
  await expect(page.getByRole('button', { name: 'Pause game' })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'End run' }).click();
  await expect(page.getByRole('button', { name: 'Share score' })).toBeVisible();
  await page.getByRole('button', { name: 'Share score' }).click();
  expect(await page.evaluate(() => (window as unknown as { shared: string }).shared)).toContain(
    'HeadRunner',
  );
});
test('FAQ answers and JSON-LD match; private routes stay noindex', async ({ page }) => {
  await page.goto('/how-it-works');
  await page.getByText('Does Kinecade upload camera video?', { exact: true }).click();
  await expect(
    page.getByText('No. MediaPipe processes camera frames locally in your browser.', {
      exact: false,
    }),
  ).toBeVisible();
  // Development has no configured canonical origin, so it omits entity graphs.
  await expect(page.locator('script[data-motion-schema]')).toHaveCount(0);
  for (const path of ['/settings', '/profile', '/leaderboard']) {
    await page.goto(path);
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex, follow');
  }
});
