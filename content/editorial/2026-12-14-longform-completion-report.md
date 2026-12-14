# Complete longform catalog verification — 14 December 2026

The remaining 24 articles were expanded and published immediately. All 25 current published articles now have at least 2,200 words and an 11-minute estimate using the unchanged 220-word-per-minute calculation. No article was deferred to the daily routine.

## Release and preservation

- Content release: `9fde9ae55782f6b7f4eecc66595a781370b22694` on canonical TechMW26/FutureTech main. Both Vercel GitHub deployment contexts reported success; the backend deployment was independently inspected as Ready with mwfuturetech.vercel.app alias.
- All seven non-main canonical branches were inspected after fetch/prune. All had zero unique commits against main; no outstanding branch needed merging.
- The catalog update is an all-or-none guarded write transaction. A changed, missing or archived target aborts the entire revision; reruns are idempotent.
- Live public API comparison confirmed unchanged slugs, titles, summaries, dates, categories, image paths and alt text. The previously expanded cache article remained unchanged.
- Each canonical article returned HTTP 200, its expected canonical URL, the complete exact revised rendered body and 11 min read.

## Checks

- 30 tests passed, including full catalog coverage, genuine length, duplicate-paragraph checks, transactional conflicts, idempotence and compact list responses.
- ESLint, production build and diff whitespace checks passed. The bounded performance audit reported no failures.
- Chrome: desktop 1728px and mobile 390×844 reading checked on the 3D performance article. No horizontal overflow; all 15 guide targets resolved. A mobile section jump positioned its heading below the header, with approximately 21px body text. Browser checks are representative, not a claim of testing all hardware.
- Journal summary response: 19,111 bytes versus 766,995 bytes for the full-body catalog response, approximately 97.5% less uncompressed JSON. This is a payload comparison, not measured billing savings.
- Future CMS publishing and editorial validation retain the 2,200-word minimum.

## Verified catalog

| Article | Words | Minutes |
| --- | ---: | ---: |
| [3d-web-experiences-mobile-performance-budget](https://www.mwfuturetech.com/news-events/3d-web-experiences-mobile-performance-budget) | 2326 | 11 |
| [ai-assistants-human-approval-and-untrusted-input](https://www.mwfuturetech.com/news-events/ai-assistants-human-approval-and-untrusted-input) | 2323 | 11 |
| [ai-evaluation-set-before-launch](https://www.mwfuturetech.com/news-events/ai-evaluation-set-before-launch) | 2220 | 11 |
| [ai-faq-cost-control-rules-before-models](https://www.mwfuturetech.com/news-events/ai-faq-cost-control-rules-before-models) | 2226 | 11 |
| [authorization-record-scope-before-admin-buttons](https://www.mwfuturetech.com/news-events/authorization-record-scope-before-admin-buttons) | 2232 | 11 |
| [business-data-export-handover-checklist](https://www.mwfuturetech.com/news-events/business-data-export-handover-checklist) | 2264 | 11 |
| [cancel-obsolete-search-requests](https://www.mwfuturetech.com/news-events/cancel-obsolete-search-requests) | 2216 | 11 |
| [dashboard-background-polling-resume-policy](https://www.mwfuturetech.com/news-events/dashboard-background-polling-resume-policy) | 2227 | 11 |
| [dashboard-reflow-small-screens](https://www.mwfuturetech.com/news-events/dashboard-reflow-small-screens) | 2264 | 11 |
| [digital-identity-verified-actions-product-design](https://www.mwfuturetech.com/news-events/digital-identity-verified-actions-product-design) | 2326 | 11 |
| [file-upload-quarantine-before-preview](https://www.mwfuturetech.com/news-events/file-upload-quarantine-before-preview) | 2221 | 11 |
| [form-error-summary-keyboard-recovery](https://www.mwfuturetech.com/news-events/form-error-summary-keyboard-recovery) | 2214 | 11 |
| [futuretech-portfolio-software-physical-products](https://www.mwfuturetech.com/news-events/futuretech-portfolio-software-physical-products) | 2376 | 11 |
| [hr-software-leave-workflow-before-dashboard](https://www.mwfuturetech.com/news-events/hr-software-leave-workflow-before-dashboard) | 2223 | 11 |
| [iot-dashboard-stale-data-sensor-health](https://www.mwfuturetech.com/news-events/iot-dashboard-stale-data-sensor-health) | 2201 | 11 |
| [modal-dialog-return-focus-after-action](https://www.mwfuturetech.com/news-events/modal-dialog-return-focus-after-action) | 2215 | 11 |
| [offline-product-design-data-freshness](https://www.mwfuturetech.com/news-events/offline-product-design-data-freshness) | 2233 | 11 |
| [prevent-lost-edits-business-software](https://www.mwfuturetech.com/news-events/prevent-lost-edits-business-software) | 2253 | 11 |
| [private-dashboard-cache-boundaries](https://www.mwfuturetech.com/news-events/private-dashboard-cache-boundaries) | 2218 | 11 |
| [product-mockup-alternative-text](https://www.mwfuturetech.com/news-events/product-mockup-alternative-text) | 2227 | 11 |
| [production-release-concurrency-shared-state](https://www.mwfuturetech.com/news-events/production-release-concurrency-shared-state) | 2212 | 11 |
| [reduced-motion-complete-reading-mode](https://www.mwfuturetech.com/news-events/reduced-motion-complete-reading-mode) | 2342 | 11 |
| [retry-after-backoff-background-jobs](https://www.mwfuturetech.com/news-events/retry-after-backoff-background-jobs) | 2229 | 11 |
| [service-website-contact-forms-reliable-mobile](https://www.mwfuturetech.com/news-events/service-website-contact-forms-reliable-mobile) | 2276 | 11 |
| [trace-slow-requests-without-logging-everything](https://www.mwfuturetech.com/news-events/trace-slow-requests-without-logging-everything) | 2236 | 11 |
