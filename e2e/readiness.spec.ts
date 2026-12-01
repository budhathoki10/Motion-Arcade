import { test, expect } from '@playwright/test';
import { installSyntheticCamera } from './synthetic-camera.mjs';

for (const [id, label] of [
  ['air-slice', 'Index finger and hand'],
  ['face-fly', 'Face'],
  ['air-box', 'Shoulders, elbows and wrists'],
  ['gesture-battle', 'Hand'],
  ['object-hunt', 'Supported household object'],
]) {
  test(`${id} verifies required tracking before starting`, async ({ page }) => {
    await installSyntheticCamera(page);
    await page.addInitScript(() => {
      Object.assign(window, { __trackingTestMissing: true });
    });
    await page.goto(`/play/${id}`);
    await page.getByRole('button', { name: 'Enable camera' }).click();
    const calibration = page.getByRole('button', { name: 'Calibrate neutral position' });
    await expect(calibration).toBeDisabled();
    const check = page.getByTestId('tracking-verification');
    await expect(check).toContainText(`${label} not detected`);
    await page.evaluate(() => Object.assign(window, { __trackingTestMissing: false }));
    await expect(check).toContainText(`${label} detected`);
    await calibration.click();
    const start = page.getByRole('button', { name: 'Start game', exact: true });
    await expect(start).toBeEnabled();
    await page.screenshot({ path: `artifacts/readiness-${id}-verified.png`, fullPage: true });
    await page.evaluate(() => Object.assign(window, { __trackingTestMissing: true }));
    await expect(start).toBeDisabled();
    await expect(check).not.toHaveClass(/verified/);
    await page.evaluate(() => Object.assign(window, { __trackingTestMissing: false }));
    await expect(start).toBeEnabled();
    await page.evaluate(() => Object.assign(window, { __trackingTestSilent: true }));
    await expect(start).toBeDisabled();
    await expect(check).toContainText('not detected');
    await expect(page.getByText('Tracking active', { exact: true })).toHaveCount(0);
    await page.screenshot({ path: `artifacts/readiness-${id}.png`, fullPage: true });
  });
}
