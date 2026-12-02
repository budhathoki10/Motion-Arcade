import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { loadEnv } from 'vite';
import hosting from './vercel.json';
import { seoConfiguration } from './src/seo/config';
import { allRoutes } from './src/seo/metadata';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';

export default defineConfig(({ mode, isSsrBuild }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const seo = seoConfiguration(env, mode === 'production');
  const commonHeaders = hosting.headers.find((h) => h.source === '/(.*)')!.headers;
  return {
    optimizeDeps: { include: ['pixi.js', 'pixi.js/unsafe-eval'] },
    define: { 'import.meta.env.VITE_SEO_CONFIG': JSON.stringify(seo) },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'static-html-preview',
        configurePreviewServer(server) {
          server.middlewares.use((req, res, next) => {
            for (const header of commonHeaders) res.setHeader(header.key, header.value);
            const url = new URL(req.url || '/', 'http://localhost');
            const pathname = url.pathname;
            const cleanPath = pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
            if (
              (pathname.endsWith('.html') || (pathname.endsWith('/') && pathname !== '/')) &&
              allRoutes.includes(cleanPath) &&
              cleanPath !== '/404'
            ) {
              res.statusCode = 308;
              res.setHeader('Location', cleanPath + url.search);
              res.end();
              return;
            }
            const distRoot = resolve('dist');
            const file = resolve(distRoot, '.' + pathname);
            if (!file.startsWith(distRoot + sep) && pathname !== '/') {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            if (pathname.includes('.')) {
              if (!existsSync(file)) {
                res.statusCode = 404;
                res.end('Not found');
                return;
              }
              if (/^\/assets\//.test(pathname))
                res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
              else if (/^\/(models|wasm|game-assets|social|icons)\//.test(pathname))
                res.setHeader('Cache-Control', 'public, max-age=86400, must-revalidate');
              return next();
            }
            const known = allRoutes.includes(pathname);
            try {
              const html = readFileSync(
                resolve(
                  distRoot,
                  pathname === '/'
                    ? 'index.html'
                    : known
                      ? pathname.slice(1) + '.html'
                      : '404.html',
                ),
                'utf8',
              );
              res.statusCode = known && pathname !== '/404' ? 200 : 404;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
              if (html.includes('content="noindex, follow"'))
                res.setHeader('X-Robots-Tag', 'noindex, follow');
              res.end(req.method === 'HEAD' ? '' : html);
            } catch {
              res.statusCode = 404;
              res.end('Not found');
            }
          });
        },
      },
    ],
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/tests/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
    },
    build: { chunkSizeWarningLimit: 650, copyPublicDir: !isSsrBuild },
  };
});
