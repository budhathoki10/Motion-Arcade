import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { loadEnv } from 'vite';
import { render, metadata, siteOrigin, publicRoutes } from '../.ssr/entry-server.js';
const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
const origin = siteOrigin(env.VITE_SITE_URL || '');
const indexable = !!origin && env.VERCEL_ENV !== 'preview' && env.VERCEL_ENV !== 'development';
const escape = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const template = await readFile('dist/index.html', 'utf8');
const routes = [
  ...publicRoutes,
  '/profile',
  '/settings',
  '/leaderboard',
  '/challenges',
  '/achievements',
  '/404',
];
for (const route of routes) {
  const meta = metadata(route, origin, indexable);
  const tags =
    `<title>${escape(meta.title)}</title><meta name="description" content="${escape(meta.description)}"/><meta name="robots" content="${meta.robots}"/>${meta.canonical ? `<link rel="canonical" href="${meta.canonical}"/>` : ''}` +
    Object.entries({
      'og:title': meta.title,
      'og:description': meta.description,
      'og:type': 'website',
      'og:site_name': 'MotionArcade',
      'og:url': meta.canonical,
      'og:image': meta.image,
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': 'MotionArcade. Your body is the controller. Ten free browser games.',
    })
      .map(([key, value]) => `<meta property="${key}" content="${escape(value)}"/>`)
      .join('') +
    Object.entries({
      'twitter:card': 'summary_large_image',
      'twitter:title': meta.title,
      'twitter:description': meta.description,
      'twitter:image': meta.image,
      'twitter:image:alt': 'MotionArcade browser arcade',
    })
      .map(([key, value]) => `<meta name="${key}" content="${escape(value)}"/>`)
      .join('') +
    meta.schemas
      .map(
        (schema) =>
          `<script type="application/ld+json" data-motion-schema>${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`,
      )
      .join('');
  const body = await render(route);
  if (body.includes('id="S:') || body.includes('$RC('))
    throw new Error(`Unresolved streaming content in ${route}`);
  const html = template
    .replace(/<title>.*?<\/title>/s, '')
    .replace(/<meta\s+(name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, '')
    .replace('</head>', tags + '</head>')
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  const file = route === '/' ? 'dist/index.html' : `dist${route}.html`;
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await writeFile(file, html);
}
await writeFile(
  'dist/robots.txt',
  indexable
    ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n',
);
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable ? publicRoutes.map((route) => `<url><loc>${origin}${route === '/' ? '/' : route}</loc></url>`).join('') : ''}</urlset>`,
);
console.log(
  `Prerendered ${routes.length} routes. Indexing ${indexable ? 'enabled for ' + origin : 'disabled: set VITE_SITE_URL to the real HTTPS production origin.'}`,
);
