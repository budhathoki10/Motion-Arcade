import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { PassThrough } from 'node:stream';
import { Layout } from './App';
export { metadata, siteOrigin, publicRoutes } from './seo/metadata';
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
          // React 19 may stream a fallback plus hidden content even after allReady.
          // Lazy modules are now resolved; a static second pass needs no inline reveal script.
          resolve(renderToStaticMarkup(element));
          stream.pipe(output);
        },
        onError: reject,
      },
    );
  });
}
