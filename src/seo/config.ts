export const brand = {
  name: 'Kinecade',
  description:
    'Ten free desktop webcam games with local computer vision and device-local progress.',
  language: 'en',
  repository: 'https://github.com/budhathoki10/Motion-Arcade',
  reviewed: '2026-12-02',
} as const;

export type SeoConfiguration = {
  origin: string;
  indexable: boolean;
  googleVerification: string;
  bingVerification: string;
  measureVitals: boolean;
};

export function siteOrigin(value: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== '/' ||
      url.search ||
      url.hash ||
      !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/.test(url.hostname)
    )
      return '';
    return url.origin;
  } catch {
    return '';
  }
}

// One policy is compiled into the browser and also used by the static generator.
// A domain alone must never opt a preview/staging build into indexing.
export function seoConfiguration(
  env: Record<string, string | undefined>,
  production = true,
): SeoConfiguration {
  const origin = siteOrigin(env.VITE_SITE_URL || '');
  const token = (value = '') => (/^[a-zA-Z0-9_-]{8,200}$/.test(value) ? value : '');
  return {
    origin,
    indexable:
      production &&
      !!origin &&
      env.SITE_INDEXING === 'true' &&
      (!env.VERCEL_ENV || env.VERCEL_ENV === 'production'),
    googleVerification: token(env.VITE_GOOGLE_SITE_VERIFICATION),
    bingVerification: token(env.VITE_BING_SITE_VERIFICATION),
    measureVitals: production && env.VITE_WEB_VITALS === 'true',
  };
}

export const privateRoutes = [
  '/profile',
  '/settings',
  '/leaderboard',
  '/challenges',
  '/achievements',
];

export function robotsText(config: SeoConfiguration) {
  if (!config.indexable) return 'User-agent: *\nDisallow: /\n';
  const searchBots = [
    '*',
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'PerplexityBot',
    'Claude-SearchBot',
  ];
  // Allow crawlers to read noindex on local-dashboard and error pages. Their
  // prerendered HTML contains no player's records; robots is not access control.
  const searchRules = searchBots.map((agent) => `User-agent: ${agent}\nAllow: /\n`).join('\n');
  // Training permission is distinct from search permission. Google-Extended also
  // controls some Gemini grounding outside Google Search; document that trade-off.
  const trainingRules = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']
    .map((agent) => `User-agent: ${agent}\nDisallow: /\n`)
    .join('\n');
  return `${searchRules}\n${trainingRules}\nSitemap: ${config.origin}/sitemap.xml\n`;
}

export const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

export const serializeSchema = (value: unknown) =>
  JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');

export function sitemapXml(routes: string[], config: SeoConfiguration) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${
    config.indexable
      ? routes
          .map(
            (route) =>
              `<url><loc>${escapeHtml(config.origin + route)}</loc><lastmod>${brand.reviewed}</lastmod></url>`,
          )
          .join('')
      : ''
  }</urlset>\n`;
}
