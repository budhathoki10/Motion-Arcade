import { test, expect } from '@playwright/test';
test('real pinned MediaPipe models initialize and face inference finds official fixture landmarks', async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const modulePath = '/src/vision/models.ts';
    const { VisionModelManager, infer } = await import(/* @vite-ignore */ modulePath);
    const blob = await (await fetch('/e2e/fixtures/portrait.jpg')).blob();
    const bitmap = await createImageBitmap(blob);
    const manager = new VisionModelManager();
    const loaded: string[] = [];
    let faceCount = 0;
    try {
      for (const kind of ['hand', 'face', 'pose', 'gesture', 'object']) {
        const model = await manager.load(kind);
        const output = infer(model, bitmap, performance.now());
        loaded.push(output.kind);
        if (output.kind === 'face') faceCount = output.result.faceLandmarks[0]?.length || 0;
      }
      return { loaded, faceCount };
    } finally {
      manager.close();
      bitmap.close();
    }
  });
  expect(result.loaded).toEqual(['hand', 'face', 'pose', 'gesture', 'object']);
  expect(result.faceCount).toBeGreaterThan(400);
});
test('model network failure stops camera tracks and exposes retry', async ({ browser }) => {
  const context = await browser.newContext({ permissions: ['camera'] });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const get = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    (window as unknown as { stopped: number }).stopped = 0;
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await get(constraints);
      for (const t of stream.getTracks()) {
        const stop = t.stop.bind(t);
        t.stop = () => {
          (window as unknown as { stopped: number }).stopped++;
          stop();
        };
      }
      return stream;
    };
  });
  await page.route('**/models/face.task', (route) => route.abort());
  await page.goto('/play/face-fly');

  await page.getByRole('button', { name: 'Enable camera' }).click();
  await expect(page.getByRole('alert')).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('button', { name: 'Retry camera' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { stopped: number }).stopped))
    .toBeGreaterThan(0);
  await context.close();
});
test('real camera pipeline calibrates, pauses on tracking loss, recovers and releases tracks on exit', async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    const state = window as unknown as { blank: boolean; stopped: number };
    state.blank = false;
    state.stopped = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d')!;
      const image = new Image();
      image.src = '/e2e/fixtures/portrait.jpg';
      await image.decode();
      let active = true;
      const draw = () => {
        if (!active) return;
        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, 640, 480);
        if (!state.blank) {
          const width = (image.width / image.height) * 480;
          ctx.drawImage(image, (640 - width) / 2, 0, width, 480);
        }
        requestAnimationFrame(draw);
      };
      draw();
      const stream = canvas.captureStream(30);
      for (const track of stream.getTracks()) {
        const original = track.stop.bind(track);
        track.stop = () => {
          state.stopped++;
          active = false;
          original();
        };
      }
      return stream;
    };
  });
  await page.goto('/play/head-runner');
  await page.getByRole('button', { name: 'Enable camera' }).click();
  const calibrate = page.getByRole('button', { name: 'Calibrate neutral position' });
  await expect(calibrate).toBeEnabled({ timeout: 45000 });
  await calibrate.click();
  // Software rendering can delay countdown timers or safely pause a cold model.
  // If it starts running, pause in that DOM commit rather than racing the runner.
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      const pause = [...document.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Pause game'),
      );
      const resume = [...document.querySelectorAll('button')].find((b) =>
        b.textContent?.includes('Resume game'),
      );
      if (pause || resume) {
        observer.disconnect();
        pause?.click();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Start game', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume game' })).toBeVisible({ timeout: 45000 });
  await page.evaluate(() => {
    (window as unknown as { blank: boolean }).blank = true;
  });
  await expect(page.locator('.game-status')).not.toContainText('Tracking active', {
    timeout: 15000,
  });
  await page.getByRole('button', { name: 'Resume game' }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Bring the required landmarks' }),
  ).toBeVisible();
  await page.evaluate(() => {
    (window as unknown as { blank: boolean }).blank = false;
  });
  await expect(page.locator('.game-status')).toContainText('Tracking active', { timeout: 15000 });
  await page.evaluate(() => {
    const state = window as unknown as { resumedRunning: boolean };
    state.resumedRunning = false;
    const observer = new MutationObserver(() => {
      if (
        [...document.querySelectorAll('button')].some((b) => b.textContent?.includes('Pause game'))
      ) {
        state.resumedRunning = true;
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Resume game' }).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { resumedRunning: boolean }).resumedRunning),
    )
    .toBe(true);
  await page.evaluate(() => {
    (window as unknown as { blank: boolean }).blank = true;
  });
  await expect(page.locator('.game-status')).not.toContainText('Tracking active', {
    timeout: 15000,
  });
  await expect(page.getByRole('heading', { name: 'Take a breath.' })).toBeVisible({
    timeout: 5000,
  });
  await page.getByRole('link', { name: 'Back to games', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { stopped: number }).stopped))
    .toBeGreaterThan(0);
});
