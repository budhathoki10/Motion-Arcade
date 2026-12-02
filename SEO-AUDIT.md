# Kinecade SEO audit

Audited locally on 2026-12-02, before this SEO implementation. The working tree already contained the Kinecade rebrand; it was preserved. No deployment, live production domain, Search Console, Bing account or traffic dataset was supplied.

## Baseline and scope

React 19.3.1, TypeScript 5.9.3, Vite 7.3.8 and React Router 7.18.7. The frontend is statically prerendered, then starts a browser app. Games use local MediaPipe plus PixiJS/Canvas. There is no backend, authentication service or remote player database.

The 21 generated HTML routes comprise 15 public pages: `/`, `/games`, `/how-it-works`, `/about`, `/privacy` and ten `/play/:gameId` pages. Five device-local dashboards (`/profile`, `/settings`, `/leaderboard`, `/challenges`, `/achievements`) are noindex. `/404` is an error page. Unknown game IDs must return a real HTTP 404. These local dashboards are publicly accessible empty application shells; their records come from the player's browser, not the host. Robots directives are not access control.

All 21 baseline pages had distinct titles/descriptions and one H1. Models and games already loaded on demand, fonts and models were same-origin, and the generated HTML included visible game setup content. Missing production configuration correctly left canonicals absent, robots blocking crawl and the sitemap empty. That is a safe staging state, not a production discovery configuration.

## Priorities

| Severity | Finding                                                                                                         | Evidence before changes                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| High     | The browser replaced prerendered HTML instead of hydrating it, causing a large desktop shift                    | `src/main.tsx` used `createRoot` unconditionally; desktop Lighthouse CLS 0.956       |
| High     | Indexing logic was duplicated in Vite, prerendering and the browser; query strings changed client robots policy | Separate checks in three files; old metadata could emit index with an invalid origin |
| High     | No explicit separation of AI search and training permission in an indexable build                               | Generated robots used one wildcard Allow group                                       |
| High     | Production indexing, domain redirects, search ownership and field measurements unverified                       | No production origin or service access supplied                                      |
| Medium   | Public schema had no stable entity IDs, publisher, website or breadcrumb relationships                          | Baseline JSON-LD inventory                                                           |
| Medium   | Hero image was lazy and full-size thumbnails served to small cards                                              | Source and Lighthouse discovery/image findings                                       |
| Medium   | Play pages mainly exposed setup controls, with little standalone explanatory content                            | Baseline HTML text inventory                                                         |
| Medium   | One generic social image for every game                                                                         | Baseline OG metadata                                                                 |
| Medium   | Canonical slash/HTML redirect behavior differed between local preview and intended hosting                      | Preview treated `/games/` as unknown                                                 |
| Medium   | No automated site-wide axe, internal-link, heading or schema relationship gate                                  | Existing tests sampled routes and discovery files                                    |
| Low      | No ownership verification configuration, optional Web Vitals instrumentation or monitoring runbook              | Repository inventory                                                                 |
| Low      | Some homepage link accessible names overrode longer visible labels                                              | Lighthouse label/content advisory                                                    |

## Measured baseline

Lighthouse **13.6.0**, Playwright Chromium, Windows, one cold navigation per form factor. Desktop uses simulated 40 ms RTT / 10 Mbps / 1x CPU; mobile uses Lighthouse's default simulated mobile profile. This is a local lab sample, not p75 field data or an INP measurement. Baseline was intentionally unconfigured/noindex, so its SEO score includes the crawlability penalty.

| Lab metric          |   Desktop |    Mobile |
| ------------------- | --------: | --------: |
| Performance         |        76 |        94 |
| Accessibility       |       100 |       100 |
| Best practices      |       100 |        96 |
| SEO                 |        66 |        66 |
| LCP                 |    720 ms |  3,126 ms |
| CLS                 |     0.956 |    0.0012 |
| Total blocking time |      0 ms |   53.5 ms |
| Transfer            | 342,586 B | 342,586 B |

Initial entry JavaScript was 290,263 B / 94,010 B gzip; CSS was 44,725 B / 10,364 B gzip. Seven baseline axe scans (`/`, `/games`, `/how-it-works`, `/about`, `/privacy`, `/play/air-slice`, `/settings`) found zero WCAG A/AA violations under the selected automated rules. This does not establish full WCAG compliance or camera-game accessibility.

Raw evidence is retained locally under `artifacts/seo/baseline.json`, `baseline-axe.json`, `baseline-{desktop,mobile}.{json,html}` and `baseline-lighthouse-summary.json`. Generated artifacts are ignored by Git. Earlier Lighthouse 12 exploratory runs were superseded by the matching 13.6 baseline.

## Strategy and applicable exclusions

Search-intent hypotheses, without search-volume research: free desktop webcam games (`/games`), webcam fruit slicing / racing / space shooting (the actual game routes), camera calibration and disabled Start help (`/how-it-works`), local camera privacy (`/privacy`), and Kinecade product identity (`/about`). Game pages own their game-specific intent; setup help owns troubleshooting. No mass keyword pages, pricing funnel, blog, customer claims or comparison pages are warranted by the current product.

There is no pagination, multilingual content, removed-content register, commercial address or published article corpus. Sitemap indexes, hreflang, 410 mappings, LocalBusiness, Article, VideoObject and testimonial schemas are therefore not added. Valid software schema must not be supplemented with invented ratings to obtain a rich result. FAQ markup may describe visible answers, but Google retired its FAQ rich-result feature in 2026.

## Official references reviewed

- [Google AI features](https://developers.google.com/search/docs/appearance/ai-features): ordinary SEO requirements apply; special AI files or markup are not required.
- [Google structured data for software](https://developers.google.com/search/docs/appearance/structured-data/software-app), [Schema.org VideoGame](https://schema.org/VideoGame) and [Google's documentation updates](https://developers.google.com/search/updates): accurate semantics and rich-result eligibility are separate.
- [OpenAI crawler documentation](https://developers.openai.com/api/docs/bots), [Perplexity crawler documentation](https://docs.perplexity.ai/docs/resources/perplexity-crawlers) and [Anthropic crawler policy](https://privacy.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler): verified search and training agent names serve different purposes.
- [Google crawler controls](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers), [robots guidance](https://developers.google.com/search/docs/crawling-indexing/robots/intro), [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Web Vitals](https://web.dev/articles/vitals) and [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json).

External rankings, indexing, AI citations, production WAF access, real-user metrics, physical webcam behavior and manual assistive-technology audits remain unverified.
