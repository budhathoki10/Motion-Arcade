import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import {
  render,
  metadata,
  publicRoutes,
  allRoutes,
  renderHead,
  robotsText,
  sitemapXml,
  buildSeoConfiguration as config,
} from '../.ssr/entry-server.js';
const template = await readFile('dist/index.html', 'utf8');
if (!template.includes('<div id="root"></div>')) {
  throw new Error(
    'Prerender requires a fresh Vite client build; refusing to duplicate existing HTML metadata.',
  );
}
const assets = await readdir('dist/assets');
const fonts = [
  'inter-latin-400-normal-',
  'inter-latin-500-normal-',
  'inter-latin-600-normal-',
  'space-grotesk-latin-500-normal-',
  'space-grotesk-latin-600-normal-',
  'space-grotesk-latin-700-normal-',
]
  .map((prefix) => assets.find((file) => file.startsWith(prefix) && file.endsWith('.woff2')))
  .filter(Boolean)
  .map(
    (file) =>
      `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin/>`,
  )
  .join('');
for (const route of allRoutes) {
  const meta = metadata(route, config);
  const body = await render(route);
  if (body.includes('id="S:') || body.includes('$RC('))
    throw new Error(`Unresolved streaming content in ${route}`);
  const html = template
    .replace(/<title>.*?<\/title>/s, '')
    .replace(/<meta\s+(name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, '')
    .replace('</head>', renderHead(meta, config) + fonts + '</head>')
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
  const file = route === '/' ? 'dist/index.html' : `dist${route}.html`;
  await mkdir(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  await writeFile(file, html);
}
await writeFile('dist/robots.txt', robotsText(config));
await writeFile('dist/sitemap.xml', sitemapXml(publicRoutes, config));
await writeFile(
  'dist/seo-build.json',
  JSON.stringify(
    { origin: config.origin, indexable: config.indexable, routes: allRoutes, publicRoutes },
    null,
    2,
  ),
);
console.log(
  `Prerendered ${allRoutes.length} routes. Indexing ${config.indexable ? `enabled for ${config.origin}` : 'disabled; production requires VITE_SITE_URL and SITE_INDEXING=true.'}`,
);
