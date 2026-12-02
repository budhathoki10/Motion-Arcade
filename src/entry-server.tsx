import { renderToPipeableStream, renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { PassThrough } from 'node:stream';
import { Layout } from './App';
export { metadata, renderHead, siteOrigin, publicRoutes, allRoutes } from './seo/metadata';
export { robotsText, sitemapXml } from './seo/config';
export { runtimeSeo as buildSeoConfiguration } from './seo/PageMetadata';
export function render(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    output.resume();
    const element = (
      <MemoryRouter initialEntries={[url]}>
        <Layout />
      </MemoryRouter>
    );
    const stream = renderToPipeableStream(
      <MemoryRouter initialEntries={[url]}>
        <Layout />
      </MemoryRouter>,
      {
        onAllReady() {
          // Preserve fulfilled Suspense markers for hydration, without inline reveal scripts.
          resolve(renderToString(element));
          stream.pipe(output);
        },
        onError: reject,
      },
    );
  });
}
