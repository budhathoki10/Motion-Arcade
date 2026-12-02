// Browser automation only. This module is never imported by application code.
export async function installSyntheticCamera(page) {
  await page.route('**/src/vision/session.ts', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `import { CameraManager } from '/src/vision/camera.ts';
      export class VisionSession {
        camera = new CameraManager();
        adapter = { calibrate: () => true };
        timer = 0;
        async start(game, video, device, onInput, onStatus, onError) {
          try {
            if (!await this.camera.start(video, device)) return;
            onStatus('Camera active · synthetic test input');
            let frame = 0;
            const sample = () => {
              if (window.__trackingTestSilent) return;
              const now = performance.now() / 1000;
              frame++;
              onInput({point:{x:.5 + Math.sin(frame * .08)*.3,y:.55},
                down: frame % 60 < 40, action: frame % 30 === 0,
                direction:0, tracked:!window.__trackingTestMissing, confidence:1, sampledAt:now, eventTime:now,
                gesture: frame % 100 < 60 ? 'Rock' : '',
                objects:[{label:'book',score:.99}]});
            };
            sample(); this.timer = setInterval(sample, 33);
          } catch(error) { onError(error.message); }
        }
        stop() { clearInterval(this.timer); this.camera.stop(); }
      }`,
    }),
  );
}

export async function startCamera(page, pauseImmediately = false) {
  await page.getByRole('button', { name: /Enable camera|Retry camera/ }).click();
  const calibrate = page.getByRole('button', { name: 'Calibrate neutral position' });
  await calibrate.waitFor();
  await calibrate.click();
  if (pauseImmediately) {
    // Short flights can finish while browser automation waits for a pointer to
    // settle. Activate the real Pause button in the first running DOM commit.
    await page.evaluate(() => {
      const observer = new MutationObserver(() => {
        const pause = [...document.querySelectorAll('button')].find((button) =>
          button.textContent.includes('Pause game'),
        );
        if (pause) {
          observer.disconnect();
          pause.click();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
  }
  await page.getByRole('button', { name: 'Start game', exact: true }).click();
  await page
    .getByRole('button', { name: pauseImmediately ? 'Resume game' : 'Pause game' })
    .waitFor({ timeout: 15000 });
}
