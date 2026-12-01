import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import hosting from './vercel.json';
import { loadEnv } from 'vite';
import { siteOrigin } from './src/seo/metadata';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { publicRoutes } from './src/seo/metadata';
export default defineConfig(({ mode, isSsrBuild }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const origin = siteOrigin(env.VITE_SITE_URL || '');
  return {
    optimizeDeps: { include: ['pixi.js', 'pixi.js/unsafe-eval'] },
    define: {
      'import.meta.env.VITE_SITE_URL': JSON.stringify(origin),
      'import.meta.env.VITE_INDEXABLE': JSON.stringify(
        origin && env.VERCEL_ENV !== 'preview' && env.VERCEL_ENV !== 'development'
          ? 'true'
          : 'false',
      ),
    },
    preview: {
      headers: Object.fromEntries(
        hosting.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value]),
      ),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'static-html-preview',
        configurePreviewServer(server) {
          server.middlewares.use((req, res, next) => {
            for (const header of hosting.headers.find((h) => h.source === '/(.*)')!.headers)
              res.setHeader(header.key, header.value);
            const pathname = new URL(req.url || '/', 'http://localhost').pathname;
            if (pathname.includes('.') && !existsSync(resolve('dist', '.' + pathname))) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            if (pathname === '/' || pathname.includes('.')) return next();
            const known = [
              ...publicRoutes,
              '/profile',
              '/settings',
              '/leaderboard',
              '/challenges',
              '/achievements',
              '/404',
            ].includes(pathname);
            try {
              const html = readFileSync(
                resolve('dist', known ? pathname.slice(1) + '.html' : '404.html'),
              );
              res.statusCode = known && pathname !== '/404' ? 200 : 404;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(html);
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
