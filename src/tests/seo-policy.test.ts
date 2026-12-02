import { describe, it, expect } from 'vitest';
import {
  seoConfiguration,
  siteOrigin,
  robotsText,
  sitemapXml,
  serializeSchema,
} from '../seo/config';
import { metadata, publicRoutes, allRoutes, renderHead } from '../seo/metadata';
import { metricDetail } from '../seo/monitoring';
const production = {
  VITE_SITE_URL: 'https://kinecade.example.org',
  SITE_INDEXING: 'true',
  VERCEL_ENV: 'production',
};

describe('environment-safe search policy', () => {
  it.each([
    [{}, true, false],
    [production, true, true],
    [production, false, false],
    [{ ...production, SITE_INDEXING: 'false' }, true, false],
    [{ ...production, VERCEL_ENV: 'preview' }, true, false],
    [{ ...production, VERCEL_ENV: 'development' }, true, false],
    [{ ...production, VERCEL_ENV: 'staging' }, true, false],
    [{ ...production, VITE_SITE_URL: 'http://localhost:5173' }, true, false],
  ])('makes an explicit safe indexing decision for %o', (env, build, expected) => {
    const config = seoConfiguration(env, build);
    expect(config.indexable).toBe(expected);
    for (const route of allRoutes) {
      expect(metadata(route, config).robots.startsWith('index,')).toBe(
        expected && publicRoutes.includes(route),
      );
    }
  });
  it.each([
    'https://127.0.0.1',
    'https://[::1]',
    'https://private.local',
    'https://demo.test',
    'https://u:p@example.org',
    'https://good.org/?token=secret',
    'https://good.org/subpath',
    'javascript:alert(1)',
  ])('rejects an unsafe origin %s', (origin) => {
    expect(siteOrigin(origin)).toBe('');
    expect(metadata('/', origin, true).robots).toBe('noindex, follow');
  });
  it('keeps search access separate from training access', () => {
    const robots = robotsText(seoConfiguration(production));
    for (const agent of [
      'Googlebot',
      'Bingbot',
      'OAI-SearchBot',
      'PerplexityBot',
      'Claude-SearchBot',
    ])
      expect(robots).toContain(`User-agent: ${agent}\nAllow: /`);
    for (const agent of ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot'])
      expect(robots).toContain(`User-agent: ${agent}\nDisallow: /`);
    expect(robotsText(seoConfiguration({ ...production, VERCEL_ENV: 'preview' }))).toBe(
      'User-agent: *\nDisallow: /\n',
    );
  });
  it('uses stable reviewed dates and excludes local routes from the sitemap', () => {
    const sitemap = sitemapXml(publicRoutes, seoConfiguration(production));
    expect((sitemap.match(/<loc>/g) || []).length).toBe(15);
    expect(sitemap).toContain('<lastmod>2026-12-02</lastmod>');
    expect(sitemap).not.toMatch(/profile|settings|achievements|404/);
    expect(sitemapXml(publicRoutes, seoConfiguration({}))).not.toContain('<loc>');
  });
  it('canonicalizes tracking queries without changing the indexing policy', () => {
    expect(metadata('/games?utm_source=example#top', seoConfiguration(production))).toEqual(
      metadata('/games', seoConfiguration(production)),
    );
  });
  it('emits complete graphs with stable IDs and safe serialized head content', () => {
    const config = seoConfiguration(production);
    for (const route of publicRoutes) {
      const meta = metadata(route, config);
      const graph = meta.schemas[0]['@graph'] as Record<string, unknown>[];
      const ids = graph.map((node) => node['@id'] as string);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.every((id) => id.startsWith(config.origin))).toBe(true);
      expect(renderHead(meta, config)).not.toContain('undefined');
      expect(meta.description.length).toBeLessThan(220);
    }
    expect(serializeSchema({ text: '</script><script>alert(1)</script>' })).not.toContain('<');
    expect(metadata('/', '', true).schemas).toEqual([]);
  });
  it('only accepts public verification tokens, without adding analytics IDs', () => {
    const config = seoConfiguration({
      ...production,
      VITE_GOOGLE_SITE_VERIFICATION: 'safe_public_token',
      VITE_BING_SITE_VERIFICATION: '"><script>alert(1)</script>',
    });
    const head = renderHead(metadata('/', config), config);
    expect(head).toContain('name="google-site-verification" content="safe_public_token"');
    expect(head).not.toMatch(/msvalidate|alert|gtag/);
  });
  it('redacts local routes and URL queries from optional performance events', () => {
    const metric = { name: 'INP' as const, value: 123.4567, rating: 'good' as const };
    expect(metricDetail(metric, '/profile?name=secret')).toEqual({
      name: 'INP',
      value: 123.457,
      rating: 'good',
      route: '/local',
    });
    expect(metricDetail(metric, '/games?token=secret').route).toBe('/games');
    expect(seoConfiguration({}).measureVitals).toBe(false);
  });
});
