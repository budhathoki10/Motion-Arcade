import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { gzipSync } from 'node:zlib';
import sharp from 'sharp';
import { allRoutes, publicRoutes, buildSeoConfiguration as config } from '../.ssr/entry-server.js';

const errors = [],
  pages = [],
  incoming = new Map();
const check = (condition, message) => {
  if (!condition) errors.push(message);
};
const exists = async (file) => {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
};
const origin = config.origin || 'https://audit.invalid';
const favicon = await sharp('dist/favicon.png').metadata();
check(favicon.width === 96 && favicon.height === 96, 'Search favicon must be 96x96');
const ico = await readFile('dist/favicon.ico');
check(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) === 1, 'Invalid ICO fallback');
const icoImage = await sharp(ico.subarray(ico.readUInt32LE(18))).metadata();
check(icoImage.width === 48 && icoImage.height === 48, 'ICO fallback image must be 48x48');
for (const route of allRoutes) {
  const file = route === '/' ? 'dist/index.html' : `dist${route}.html`;
  const html = await readFile(file, 'utf8');
  const dom = new JSDOM(html, { url: origin + route });
  const doc = dom.window.document;
  check(
    doc.querySelector('link[rel="icon"][type="image/png"][sizes="96x96"]')?.getAttribute('href') ===
      '/favicon.png',
    `${route}: missing raster search favicon`,
  );
  const description = doc.querySelector('meta[name="description"]')?.content;
  const robots = doc.querySelector('meta[name="robots"]')?.content;
  const canonical = doc.querySelector('link[rel="canonical"]')?.href;
  const isPublic = publicRoutes.includes(route);
  const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].map((node) =>
    JSON.parse(node.textContent),
  );
  check(doc.documentElement.lang === 'en', `${route}: missing document language`);
  check(
    doc.querySelectorAll('title').length === 1 && doc.title.includes('Kinecade'),
    `${route}: invalid title`,
  );
  check(
    doc.querySelectorAll('meta[name="description"]').length === 1 && description?.length >= 40,
    `${route}: invalid description`,
  );
  check(doc.querySelectorAll('h1').length === 1, `${route}: expected one H1`);
  check(
    doc.querySelector('main')?.textContent.trim().length > 100,
    `${route}: missing public HTML content`,
  );
  check(
    robots?.startsWith('index,') === (config.indexable && isPublic),
    `${route}: unexpected robots policy`,
  );
  check(
    (canonical || '') === (config.origin && isPublic ? config.origin + route : ''),
    `${route}: canonical mismatch`,
  );
  check(
    schema.length === (config.origin && isPublic ? 1 : 0),
    `${route}: conflicting structured data`,
  );
  if (schema.length) {
    const graph = schema[0]['@graph'];
    const ids = graph.map((node) => node['@id']);
    check(
      new Set(ids).size === ids.length && ids.every((id) => id.startsWith(config.origin)),
      `${route}: invalid entity IDs`,
    );
    check(
      !JSON.stringify(graph).match(/aggregateRating|reviewCount|ratingValue/),
      `${route}: unsupported review claims`,
    );
  }
  if (isPublic && route !== '/')
    check(!!doc.querySelector('nav[aria-label="Breadcrumb"]'), `${route}: missing breadcrumb`);
  for (const img of doc.images) {
    check(
      img.hasAttribute('alt') && img.width > 0 && img.height > 0,
      `${route}: image needs alt/dimensions`,
    );
    check(
      await exists('dist' + new URL(img.src, origin).pathname),
      `${route}: missing image ${img.src}`,
    );
  }
  for (const attr of [
    'og:title',
    'og:description',
    'og:image',
    'og:image:alt',
    'og:image:width',
    'og:image:height',
  ])
    check(
      doc.querySelectorAll(`meta[property="${attr}"]`).length === 1,
      `${route}: missing/duplicated ${attr}`,
    );
  const social = new URL(doc.querySelector('meta[property="og:image"]').content, origin);
  const png = await readFile('dist' + social.pathname);
  check(
    png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630,
    `${route}: wrong social image dimensions`,
  );
  let previousHeading = 0;
  for (const heading of doc.querySelectorAll(
    'main h1, main h2, main h3, main h4, main h5, main h6',
  )) {
    const level = Number(heading.tagName.slice(1));
    check(
      level <= previousHeading + 1,
      `${route}: skipped heading level at ${heading.textContent}`,
    );
    previousHeading = level;
  }
  const links = [];
  for (const anchor of doc.querySelectorAll('a[href]')) {
    const url = new URL(anchor.href, origin);
    if (url.origin !== origin) continue;
    links.push(url.pathname);
    check(allRoutes.includes(url.pathname), `${route}: broken internal route ${url.pathname}`);
    incoming.set(url.pathname, (incoming.get(url.pathname) || 0) + 1);
    if (url.pathname === route && url.hash)
      check(
        !!doc.getElementById(decodeURIComponent(url.hash.slice(1))),
        `${route}: broken anchor ${url.hash}`,
      );
  }
  pages.push({
    route,
    title: doc.title,
    description,
    canonical,
    robots,
    schemaNodes: schema[0]?.['@graph']?.length || 0,
    links,
    htmlBytes: Buffer.byteLength(html),
  });
  dom.window.close();
}
check(new Set(pages.map((page) => page.title)).size === pages.length, 'Duplicate page titles');
check(
  new Set(pages.map((page) => page.description)).size === pages.length,
  'Duplicate descriptions',
);
for (const route of publicRoutes) check(incoming.has(route), `Orphan public page: ${route}`);
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const sitemapDom = new JSDOM(sitemap, { contentType: 'text/xml' });
const urls = [...sitemapDom.window.document.querySelectorAll('loc')].map(
  (node) => node.textContent,
);
check(urls.length === (config.indexable ? publicRoutes.length : 0), 'Wrong sitemap URL count');
for (const url of urls)
  check(
    publicRoutes.includes(new URL(url).pathname) && new URL(url).origin === config.origin,
    `Invalid sitemap URL ${url}`,
  );
sitemapDom.window.close();
const home = new JSDOM(await readFile('dist/index.html', 'utf8'));
const initialJs = home.window.document
  .querySelector('script[type="module"][src]')
  .getAttribute('src');
const content = await readFile('dist' + initialJs);
check(gzipSync(content).length < 120_000, 'Initial JavaScript exceeds 120 KB gzip budget');
const hero = home.window.document.querySelector('.hero-feature img');
check(
  hero?.getAttribute('loading') === 'eager' && hero?.getAttribute('fetchPriority') === 'high',
  'Homepage hero is not prioritized',
);
home.window.close();
await mkdir('artifacts/seo', { recursive: true });
await writeFile(
  'artifacts/seo/after-static.json',
  JSON.stringify(
    {
      config,
      pages,
      initialJavaScript: { bytes: content.length, gzip: gzipSync(content).length },
      errors,
    },
    null,
    2,
  ),
);
if (errors.length) throw new Error(errors.join('\n'));
console.log(
  `SEO gate passed: ${pages.length} HTML routes, ${publicRoutes.length} public routes, schema, links, social images, sitemap and ${gzipSync(content).length} B gzip initial JS.`,
);
