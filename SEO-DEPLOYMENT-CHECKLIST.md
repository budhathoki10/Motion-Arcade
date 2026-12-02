# SEO deployment checklist

This is static-hosting preparation. Nothing has been published or connected to an external account by this task.

## Before building

1. Use Node **22.19 or newer** and npm. Lighthouse 13.6 requires this minimum. This machine initially had Node 22.17, so its Lighthouse runs used an isolated `npm exec --package=node@22.23.5 -- node scripts/measure-seo.mjs` runtime without replacing system Node.
2. Run `npm ci`, `npm run models:download`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run test:e2e`. Keep the lockfile and model hashes. No model credentials or paid API keys are needed.
3. Choose the actual HTTPS production origin. Do not invent a domain or copy the reserved `kinecade.example.org` test origin from CI into production.
4. Configure `VITE_SITE_URL` with that origin only, without a path, query, port or credentials. Set `SITE_INDEXING=true` **only for production**. A URL alone leaves indexing off. Vercel `preview` and `development` environments override an indexing opt-in and remain blocked.
5. Leave `.env.example` values empty/disabled in development. Only public ownership tokens belong in `VITE_GOOGLE_SITE_VERIFICATION` and `VITE_BING_SITE_VERIFICATION`; obtain them from the owner's verified Search Console and Bing Webmaster accounts. All VITE variables are public build inputs, never secrets.
6. Keep `VITE_WEB_VITALS=false` unless local performance events are wanted. There is no default outbound analytics collector.

## Build and verify

Run `npm run build`, `npm run seo:check` and `npm run test:e2e:production`. `npm run seo:lighthouse` starts a temporary production preview on port 4183 and closes it afterward; `SEO_AUDIT_URL` can point at an already-running server instead. Use the same tool version/profile when comparing lab results.

The CI workflow checks both safe, unconfigured output and indexable output using a reserved test origin. The test origin is never a deployment target. Do not publish the resulting CI fixture build.

Inspect the actual production candidate, not an earlier staging build:

- `dist/seo-build.json` shows the expected origin and `indexable: true`.
- All 15 public pages have the correct absolute canonical, index/follow directive, one graph and page-specific sharing metadata. Five local dashboards and `/404` remain noindex with no canonical or graph.
- `robots.txt` permits search crawlers and points to the right sitemap. `sitemap.xml` contains exactly the public URLs and reviewed content dates. It never uses the build timestamp as lastmod.
- Game-specific social PNGs resolve at 1200×630; all thumbnail variants, fonts, matching WASM and five model binaries exist.
- Camera/model requests begin only after a player explicitly enables the camera. No test fixtures appear in `dist`.

## Hosting and domain checks

Use Vercel's existing static build configuration. `cleanUrls: true` and `trailingSlash: false` implement the extensionless policy; the local preview tests equivalent 308 redirects. The platform should enforce HTTPS. Choose one apex/www hostname and configure a permanent redirect from the other in the hosting dashboard once the actual domain is known. An HTML canonical alone does not implement a cross-domain redirect.

On the deployed host, verify `/`, every game, `/games/`, `/games.html`, an unknown path, an unknown game and a missing asset. Expect a single permanent redirect for slash/HTML aliases, 200 for known content, and a real 404 for missing content. There are no known removed pages requiring a fabricated 410 mapping. Do not add an SPA wildcard rewrite that turns unknown URLs into 200 responses.

Check CSP, HSTS, camera-only Permissions-Policy, nosniff, noindex headers on local dashboards, hashed-asset immutable caching and revalidating model/image caches. Vercel handles transfer compression; verify Content-Encoding on the actual CDN. Local Lighthouse transfer measurements are not evidence of production Brotli behavior.

Protect staging deployments with hosting access protection when privacy requires it. Robots and noindex do not authenticate users or conceal content. Player records stay in browser storage; there is no hosted account database to protect with a new login system.

## Search and AI access

Submit the sitemap in the owner's Search Console and Bing Webmaster Tools accounts. Inspect representative URLs and compare Google's fetched HTML with the deployed HTML. Run Google's Rich Results Test and Schema.org validator manually on the real URLs. Valid software markup without genuine reviews does not meet all of Google's software rich-result requirements; never fabricate reviews to fix that warning. Google has retired FAQ rich results; the retained FAQ graph describes the visible answers.

Verify WAF/CDN rules allow actual Googlebot, Bingbot, OAI-SearchBot, PerplexityBot and Claude-SearchBot traffic. Match official published IP ranges or verified forward/reverse DNS; a User-Agent string alone is not proof of identity. Do not disable security for arbitrary spoofed bots.

Training groups remain blocked for GPTBot, ClaudeBot, Google-Extended and Common Crawl's CCBot. Google-Extended also affects some Gemini grounding outside Search, so this conservative policy may limit that exposure. Google Search AI features use Googlebot. Changing training permission needs an explicit owner decision.

Complete physical-webcam, screen-reader, keyboard, zoom and real-device checks before a broad release. Responsive public pages are tested; mobile gameplay is still outside this release's verified support.
