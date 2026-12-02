import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';

// Supply an existing server URL, or start and close a local production preview.
const server = process.env.SEO_AUDIT_URL
  ? undefined
  : await preview({ preview: { host: '127.0.0.1', port: 4183, strictPort: true } });
const base = process.env.SEO_AUDIT_URL || 'http://127.0.0.1:4183';
const label = process.env.SEO_AUDIT_LABEL || 'after';
if (!/^[a-z0-9-]+$/.test(label)) throw new Error('Use a simple audit label.');
await mkdir('artifacts/seo', { recursive: true });
const chrome = await launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ['--headless', '--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const results = [];
  for (const formFactor of ['desktop', 'mobile']) {
    const run = await lighthouse(base, {
      port: chrome.port,
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      output: ['json', 'html'],
      logLevel: 'error',
      ...(formFactor === 'desktop'
        ? {
            formFactor: 'desktop',
            screenEmulation: {
              mobile: false,
              width: 1350,
              height: 940,
              deviceScaleFactor: 1,
              disabled: false,
            },
            throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1 },
          }
        : {}),
    });
    if (!run || run.lhr.runtimeError) throw new Error(JSON.stringify(run?.lhr.runtimeError));
    await writeFile(`artifacts/seo/${label}-${formFactor}.json`, run.report[0]);
    await writeFile(`artifacts/seo/${label}-${formFactor}.html`, run.report[1]);
    const { lhr } = run;
    const result = {
      lighthouseVersion: lhr.lighthouseVersion,
      formFactor,
      scores: Object.fromEntries(
        Object.entries(lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)]),
      ),
      lcpMs: lhr.audits['largest-contentful-paint'].numericValue,
      cls: lhr.audits['cumulative-layout-shift'].numericValue,
      tbtMs: lhr.audits['total-blocking-time'].numericValue,
      transferBytes: lhr.audits['total-byte-weight'].numericValue,
      failures: Object.entries(lhr.audits)
        .filter(([, value]) => value.score !== null && value.score < 1)
        .map(([id, value]) => ({ id, title: value.title, displayValue: value.displayValue })),
    };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  await writeFile(
    `artifacts/seo/${label}-lighthouse-summary.json`,
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        base,
        note: 'One cold navigation per viewport. Simulated lab measurements, not field p75 or INP.',
        results,
      },
      null,
      2,
    ),
  );
} finally {
  await chrome.kill();
  await new Promise((resolve) => (server ? server.httpServer.close(resolve) : resolve()));
}
