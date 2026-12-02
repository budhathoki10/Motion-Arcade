# SEO implementation

Implemented for Kinecade on 2026-12-02. The React/Vite frontend, existing design, camera-only desktop gameplay and local progress boundary are retained. Nothing was published.

## Search architecture

`src/seo/config.ts` owns brand facts, reviewed dates, validated HTTPS origins, explicit indexing opt-in, search/training crawler policy, verification tokens and serialization. `metadata.ts` generates page-specific titles, descriptions, canonicals, social tags and JSON-LD for the 15 public routes. Build and browser now use the same compiled configuration and head entries. Query parameters canonicalize to the clean route instead of flipping client indexing after load.

Invalid or missing domains, development and non-production Vercel environments stay noindex. Local dashboards and unknown routes never receive public graphs or canonicals. Static hosting exposes only default dashboard shells; it never receives or serializes a player's LocalStorage records.

The graph relates a project publisher, website, page, breadcrumbs and the actual game/software entity through stable absolute IDs. The library has an ItemList. Visible setup FAQs share their answers with the FAQPage graph. No ratings, awards, reviews, contact details or professional credentials were invented. Google's software rich results require genuine reviews, which this project lacks; FAQ rich results have been retired. Schema syntax and relationships are locally tested; external validators remain a release action.

The sitemap contains only public pages and uses a reviewed content date rather than a build timestamp. Fifteen pages do not need a sitemap index. Search robots can crawl noindex dashboards to read that directive; robots is not authentication. Search crawlers are allowed separately from GPTBot, ClaudeBot, Google-Extended and CCBot. The conservative Google-Extended block also limits some Gemini grounding outside Google Search. No experimental llms.txt file is added because the app has no separate API/knowledge corpus to maintain; it is not a ranking requirement.

## Useful public content and sharing

Each real game now includes a short definition, steps, goal, tracking tips, desktop requirements and relevant game/help/privacy links. Setup help explains the detection tick, disabled Start, permissions and model downloads, with a factual requirements table. About links to the verified source repository and issue tracker and displays the product-information review date. Privacy describes optional local performance events accurately.

Breadcrumbs are visible and keyboard accessible. Library cards and achievement titles use correct heading levels while keeping their existing typography. Logo and card accessible names match visible labels. The scrollable requirements table has a labelled, keyboard-focusable region.

Ten game-specific 1200×630 social PNGs derive from real gameplay captures, not promotional substitutes. Ten 400 px WebP variants support responsive cards. The homepage hero loads eagerly with high priority; other cards remain lazy. Image dimensions are retained, and mobile cards crop rather than stretch.

## Rendering, performance and privacy

The browser hydrates the prerendered page instead of replacing it. The prerenderer retains fulfilled Suspense markers without executable inline reveal scripts. Progress restoration and today's challenge update after the matching initial render; a profile form also refreshes its draft from restored data. Existing scores/settings use the original storage key. Critical self-hosted fonts are preloaded.

Routes, games, PixiJS and vision models remain lazy. Hashed bundles retain immutable cache headers; image/model caches revalidate. HTTPS HSTS is prepared without making assumptions about other subdomains. The preview server mirrors clean-route redirects, real 404s, noindex headers and cache behavior. Actual CDN compression, hostname redirects and WAF settings require the deployed host.

Optional `web-vitals` instrumentation emits volatile local events only. It sends no requests and retains no identifier, query, referrer, score or biometric data. Search ownership tokens are configurable, but no external account or analytics stream is connected.

## Modified implementation files

| Area                    | Files                                                                                                                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Metadata/policy/content | `src/seo/config.ts`, `metadata.ts`, `content.ts`, `PageMetadata.tsx`, `monitoring.ts`, `src/vite-env.d.ts`                                                                                                  |
| Rendering/persistence   | `src/main.tsx`, `entry-server.tsx`, `App.tsx`, `hooks/useToday.ts`, `store/progress.ts`                                                                                                                     |
| Public UI/content       | `src/components/Art.tsx`, `Common.tsx`, `Breadcrumbs.tsx`, `GameGuide.tsx`; `src/pages/Home.tsx`, `Library.tsx`, `Info.tsx`, `Play.tsx`, `Progress.tsx`; both stylesheets                                   |
| Build/hosting/assets    | `scripts/prerender.mjs`, `generate-assets.mjs`, `check-seo.mjs`, `measure-seo.mjs`; `vite.config.ts`, `vercel.json`, `.env.example`, `package.json`, lockfile, generated thumbnail/social files             |
| Verification/CI         | `src/tests/seo.test.ts`, `seo-policy.test.ts`, `progress.test.ts`; `e2e/arcade.spec.ts`, `audit.spec.ts`, `production.spec.ts`, `seo-production.spec.ts`; Playwright configs and `.github/workflows/ci.yml` |
| Reports/licensing       | The five SEO reports, `THIRD_PARTY_LICENSES.md`, `IMPLEMENTATION_STATUS.md`, README and asset-license notes                                                                                                 |

New tooling uses exact versions: axe Playwright 4.14.1, Lighthouse 13.6.0, chrome-launcher 1.2.2 and optional web-vitals 6.2.3. Node 22.19+ is required for Lighthouse. Production dependencies and development dependencies reported zero known npm advisories after installation. These are point-in-time audit results, not a security guarantee.

## Verification evidence

The synthetic camera helper now supports activating the real Pause button on the first running DOM commit for FaceFly's lifecycle test. This avoids waiting for pointer stability until a short flight naturally ends; it does not replace game logic or remove the score-freeze, resume or persistence assertions. The helper declaration is updated, and development model/GPU tests run with one worker. Final verification passed 111 unit tests, all 37 development browser tests, and all eight production tests in each indexing state.

See SEO-SCORECARD.md for final measured outcomes and the distinction between lab results, engineering assessments and external checks. Raw reports are under ignored `artifacts/seo`, with CI configured to retain them. No tests were disabled and no physical webcam verification is claimed.
