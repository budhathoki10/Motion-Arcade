# SEO and performance monitoring

No Search Console property, Bing account, GA4 stream, analytics collector or AI-search reporting service was connected during this task. This runbook defines what to configure and inspect after the owner deploys the site.

## Optional instrumentation already implemented

`VITE_WEB_VITALS=true` lazily enables Google's `web-vitals` package. The browser emits `kinecade:web-vital` events containing only `name`, rounded `value`, `rating` and the initial public route. Local/unknown routes are grouped as `/local`; URL queries, metric IDs, referrers, player names, scores, landmarks and camera data are excluded. No event is written to storage or sent over the network.

To inspect a navigation locally, attach a listener in browser developer tools before interacting:

```js
window.addEventListener('kinecade:web-vital', (event) => console.table(event.detail));
```

LCP/CLS can finalize when the document is hidden; INP requires a qualifying interaction. These are document-navigation measurements, not separate synthetic metrics for each SPA route. A local event stream alone cannot calculate population p75. A future collector needs a privacy policy update, a deliberate consent/retention decision, a documented destination, an explicit CSP change if external, and verification that no extra fields are transmitted. None is silently added here.

GA4 is optional, not required for SEO or games. Do not add an invented measurement ID. If the owner chooses GA4 or another service, assess consent requirements for the actual audience and deployment, load it only according to that decision, and test the consent-denied path. This repository remains usable without analytics or a backend.

## Ownership and reports

Use the public Google/Bing verification-token environment variables, or provider-supported DNS verification. After ownership is verified, submit `/sitemap.xml`, inspect the home, library, setup guide and representative game URLs, and watch indexing/exclusion reports. Noindex local dashboards and errors are intentional; public pages unexpectedly excluded are an incident to investigate.

Track queries such as desktop webcam games, hand-tracking fruit slicing, webcam racing, camera calibration and disabled Start help as **hypotheses**. No keyword-volume tool or ranking dataset was used. Evaluate actual impressions, clicks, query intent, useful game starts and repeat usage before creating content.

AI-search referral reports can count visits from identifiable referring domains or tagged inbound links, subject to privacy choices. They cannot prove all citations, prompt-level visibility or answer quality. Referrers may be absent or obscured. Google Search AI-feature reporting and provider dashboards should be checked against their current documentation; do not attribute all organic traffic to AI. This task does not install referral tracking.

## Cadence

| When                      | Check                                                                                                             | Response                                                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Every change              | Typecheck, lint, units, development E2E, static SEO gate and both production indexing states                      | Fix failures before release; never hide a failed test                            |
| Each release              | Lighthouse with the same version/profile, real redirects/statuses, social previews and a no-JavaScript smoke test | Compare retained JSON/HTML reports; distinguish lab variability from regressions |
| Weekly after launch       | Search Console/Bing crawl errors, sitemap coverage, unexpected noindex, broken links and model download errors    | Reproduce using the deployed response and check build/environment settings       |
| After enough real traffic | LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 at p75, separated by relevant device groups                                  | Use actual field data; do not substitute Lighthouse total blocking time for INP  |
| Monthly                   | Official crawler names/IP verification guidance, dependency audit, content accuracy and accessibility spot checks | Update policy/tests with evidence; do not blanket-disable bot protection         |

`npm run seo:check` catches duplicate metadata, bad canonicals, broken internal links, skipped heading levels, missing image dimensions/alt attributes, incorrect graphs, orphan pages, sitemap errors and an initial JS gzip budget above 120 KB. Production browser tests add no-JavaScript content, hydration errors, query-policy consistency, redirects, statuses, axe checks and responsive overflow. Lighthouse reports are uploaded by CI; noisy absolute performance scores do not block unrelated changes automatically.

Change `brand.reviewed` only after reviewing affected product content. The sitemap uses this reviewed date, not a fresh timestamp on every build. Revisit per-page dates if the site grows beyond its current small shared content set.

Raw local reports live under ignored `artifacts/seo`; CI uploads those reports and browser failure artifacts. Keep representative before/after reports outside ephemeral CI retention when planning a release. Do not include user data, webcam recordings, credentials or authentication cookies in shared evidence.

Search indexing, rich results, rankings and AI citations are external outcomes. The implementation improves eligibility and clarity without guaranteeing any of them.
