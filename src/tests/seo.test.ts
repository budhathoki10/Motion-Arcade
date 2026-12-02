import { describe, it, expect } from 'vitest';
import { metadata, publicRoutes, siteOrigin, faqs } from '../seo/metadata';
describe('search metadata', () => {
  it('provides unique public titles and honest game schema', () => {
    const pages = publicRoutes.map((p) => metadata(p, 'https://kinecade.dev', true));
    expect(new Set(pages.map((p) => p.title)).size).toBe(publicRoutes.length);
    for (const p of pages) {
      expect(p.title).toContain('Kinecade');
      expect(JSON.stringify(p)).not.toMatch(/motionarcade/i);
      expect(p.robots).toContain('index, follow');
      expect(p.canonical).toMatch(/^https:\/\/kinecade.dev\//);
    }
    const game = metadata('/play/air-slice', 'https://kinecade.dev', true);
    const graph = game.schemas[0]['@graph'] as Record<string, unknown>[];
    expect(
      graph.find((node) => node['@id'] === 'https://kinecade.dev/play/air-slice#game'),
    ).toMatchObject({ name: 'AirSlice', isAccessibleForFree: true });
    expect(JSON.stringify(game.schemas)).not.toMatch(/aggregateRating|reviewCount/);
  });
  it('never indexes local/private or unknown routes', () => {
    for (const path of [
      '/settings',
      '/profile',
      '/leaderboard',
      '/challenges',
      '/achievements',
      '/not-a-page',
    ]) {
      const p = metadata(path, 'https://kinecade.dev', true);
      expect(p.robots).toBe('noindex, follow');
      expect(p.canonical).toBe('');
      expect(p.schemas).toEqual([]);
    }
  });
  it('defaults to noindex without an invented domain', () => {
    expect(metadata('/').robots).toBe('noindex, follow');
    expect(metadata('/').canonical).toBe('');
    expect(siteOrigin('http://localhost:5173')).toBe('');
    expect(siteOrigin('https://demo.invalid')).toBe('');
    expect(siteOrigin('https://user:pass@host.com')).toBe('');
    expect(siteOrigin('https://site.com/subpath')).toBe('');
    expect(siteOrigin('https://kinecade.dev/')).toBe('https://kinecade.dev');
  });
  it('uses the same visible answers in FAQ structured data', () => {
    const graph = metadata('/how-it-works', 'https://kinecade.dev', true).schemas[0][
      '@graph'
    ] as Record<string, unknown>[];
    const faq = graph.find((s) => s['@type'] === 'FAQPage');
    expect((faq?.mainEntity as unknown[]).length).toBe(faqs.length);
    expect(JSON.stringify(faq)).toContain('does not record or upload');
  });
});
