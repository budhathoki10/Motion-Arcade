# SEO scorecard

Assessment date: 2026-12-02. Scores below are an **engineering assessment**, not measured rankings, AI citations, traffic or an external certification. They use the requested rubric and the repository/browser evidence. Lighthouse measurements are reported separately. No category receives a perfect score for unverified production behavior.

| Category                 | Maximum | Before |  After | Implemented evidence                                                                                                                 | Remaining limitation                                                                                               |
| ------------------------ | ------: | -----: | -----: | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Technical SEO            |      20 |     14 |     19 | Shared indexing policy, safe origins, canonical/query consistency, sitemap, redirects, real 404s, no-JS HTML and route/link gate     | Real domain, CDN and cross-host redirects unverified                                                               |
| On-page SEO              |      15 |     10 |     13 | Unique metadata, game-specific instructions, relevant internal links, clear free/desktop/camera requirements, correct heading levels | Search-intent mapping is a hypothesis; no query-volume or live engagement dataset                                  |
| AEO                      |      15 |      8 |     13 | Direct game definitions, setup instructions, disabled-Start answer, troubleshooting and requirements table                           | No evidence of featured snippets or answer-engine selection                                                        |
| GEO / AI discoverability |      15 |      5 |     12 | Consistent product entity, publisher/source links, original gameplay previews and verified search/training crawler separation        | WAF access and actual AI citations unverified; conservative training policy limits some Gemini grounding           |
| Performance              |      15 |      7 |     13 | Hydration, delayed local restoration, prioritized hero, responsive WebP and font preload; retained lazy games/models                 | Local lab samples only; no field p75 LCP/INP/CLS or cross-device gameplay benchmark                                |
| Structured data          |      10 |      3 |      8 | Stable absolute entity IDs, page/site/publisher/game/breadcrumb relationships, visible FAQ and library list, escaped JSON            | External validators not run on a deployed domain; no genuine reviews for software rich-result eligibility          |
| Accessibility            |       5 |      4 |      4 | Full-route desktop and selected mobile axe tests, keyboard checks, heading/name fixes and focusable table                            | Screen-reader, zoom, motor/vision and real-device checks remain; camera games are not fully accessible to everyone |
| Analytics / monitoring   |       5 |      0 |      3 | Public ownership-token configuration, optional local Web Vitals events, CI reports and monitoring runbook                            | No external collector, Search Console/Bing connection or population data                                           |
| **Total**                | **100** | **51** | **85** | Local implementation assessment                                                                                                      | Production outcomes remain unverified                                                                              |

## Automated results and interpretation

- TypeScript, ESLint and 111 unit tests passed. The development browser suite passed all 37 tests; a focused final homepage/navigation test also passed after the logo's accessible-name correction.
- All eight production tests passed with indexing enabled for a reserved example origin. They include real model/worker initialization under CSP, all public routes, query URLs, client navigation, 21 no-JavaScript routes, known/unknown HTTP statuses, redirect targets, no premature camera/model requests, local preference restoration and keyboard navigation.
- The final configured axe runs found zero violations across 21 desktop routes and six mobile routes, with no horizontal overflow in those checks. Automated coverage is not full WCAG 2.2 AA compliance.
- The static gate passed 21 HTML routes and 15 public routes, checking unique metadata, sitemap/canonicals, schema IDs, internal links, headings, image attributes and social PNG dimensions. Runtime and development npm dependencies reported zero known advisories at the final audit.
- Earlier accessibility runs failed on logo label/content mismatch and the mobile table's keyboard access. Those failures drove source fixes; their rules were not excluded. The FaceFly timing failure reproduced during parallel validation. Its fixture now activates the real Pause button on the first running DOM commit, while preserving score-freeze, resume and result-persistence assertions. Camera-heavy tests run with one worker to avoid competing model/GPU workloads. The final complete run passed all 37 tests. Physical webcam accuracy was not tested.

## Measured lab results

The final default noindex build also passed the static SEO gate and all eight production browser tests. Its origin is empty, indexing is false and its sitemap contains no production URLs. It is safe for the owner to configure later; no reserved test host remains enabled in the final build.

Matching Lighthouse 13.6.0 cold-navigation results follow. Desktop used the same simulated desktop profile; mobile used the same default simulated mobile profile. These are single samples, not statistical field results. The baseline was intentionally noindex; the indexable reserved-origin candidate is a test fixture, not a deployed site. A higher SEO lab score therefore includes the explicit indexing configuration as well as code changes. No population p75 or INP score is inferred from a navigation benchmark.

| Measurement              | Desktop before | Desktop after | Mobile before | Mobile after |
| ------------------------ | -------------: | ------------: | ------------: | -----------: |
| Performance              |             76 |           100 |            94 |           95 |
| Accessibility            |            100 |           100 |           100 |          100 |
| Best practices           |            100 |           100 |            96 |          100 |
| SEO                      |             66 |           100 |            66 |          100 |
| LCP (ms)                 |            720 |           788 |          3126 |         2944 |
| CLS                      |         0.9565 |        0.0000 |        0.0012 |       0.0000 |
| Total blocking time (ms) |              0 |             0 |          53.5 |           54 |
| Transfer (B)             |         342586 |        362769 |        342586 |       327761 |

The final desktop CLS improvement followed moving LocalStorage restoration inside the hydrated route boundary, not a disabled measurement. Intermediate runs still shifted and were used to locate the cause. The final mobile lab LCP was 2.94 s, above the 2.5 s target despite its performance score of 95. This remains a performance limitation; no field Core Web Vitals pass is claimed. No INP field measurement exists.

The configured candidate entry bundle was about 298 KB / 96.95 KB gzip, versus 290 KB / 94.01 KB gzip before. Shared metadata/content adds roughly 3 KB gzip; this was not a blanket JavaScript size reduction. Complete configured static output measured 75,180,435 B (about 71.70 MiB), including 39,567,200 B of models, 4,522,131 B of game artwork and 6,598,245 B of game social images. These social images load for sharing, not as homepage promotional imagery. Later HTML-only changes can slightly alter the total.

Remaining manual actions: set the actual origin and production indexing opt-in, verify domain redirects and CDN/WAF behavior, connect search properties if wanted, validate live structured data, collect sufficient field traffic, and perform physical-webcam and manual accessibility/device checks. Nothing was deployed or externally connected.
