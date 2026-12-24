# Daily performance maintenance

Run `npm run build`, then `npm run audit:performance -- --live`. The audit makes eight sequential public requests with 15-second timeouts. It is a bounded smoke check, not a traffic stress test or field Core Web Vitals measurement. Record its JSON with the date and compare like-for-like timings. A single fast response does not establish capacity or billing savings.

Baseline before the December 11 caching change: `/directors/aviraj-sharma-hero.webp` returned `no-cache, no-store, must-revalidate` and Vercel MISS. Main entry is 74,395 bytes gzip; homepage route is 23,351 bytes gzip. The audit enforces a 110 KB gzip ceiling on these individual entries. This is not a total page budget: the 3D vendor and model are additional deferred payloads.

Public media directories now use a one-hour browser TTL and a one-day shared cache TTL, with stale revalidation. Non-hashed filenames deliberately do not use immutable caching. An overwritten asset may remain in a browser cache up to an hour; use a new filename for an urgent replacement. Hashed bundles retain their year-long immutable caching. Marketing HTML retains its current revalidation policy.

Only successful public published-post JSON opts into a 30-second browser and 60-second shared cache. It may remain stale during the next 60-second background revalidation window. An editorial archive can therefore take up to approximately two minutes to disappear from cached feeds. Do not apply this policy to drafts, enquiries, traffic, admin, AI, settings that control enquiry acceptance, or error responses. Their default remains no-store. Future urgent removal requirements need explicit cache invalidation rather than a longer TTL.

Each daily run should check cache headers, request failures, entry bundle sizes and regressions in important mobile/desktop journeys. Inspect browser loading/network geometry and field Web Vitals or Vercel usage data when accessible. Preserve 3D functionality, reduced-motion behaviour, forms and SEO. Avoid paid APIs, unbounded synthetic traffic, fabricated enquiries or production database load generators. Traffic capacity and actual dollar savings require provider measurements; never infer them from cache configuration alone.

Only publish a performance change after focused tests, lint and build pass. Verify GitHub SHA, Vercel readiness and actual custom-domain headers separately. Keep dated measurements in `content/performance/`. Daily work is part of the existing local 09:00 SEO heartbeat and depends on the device and connected accounts being available. Do not make unnecessary edits solely to satisfy a daily quota.

December 11 live verification: the media probe returned Vercel HIT and the new one-hour browser cache policy. Public posts returned public max-age=30. The custom-domain /api/admin probe returned an existing HTTP 503 while remaining no-store; the audit records that status but only enforces privacy on that probe. An empty performance failures array therefore does not establish admin health. Provider billing and traffic capacity were not measured.

## Mandatory branch integration before publication

The earlier AGENTS.md instructions were revoked. The separate user requirement remains: before every GitHub push or production deploy, fetch and inspect all canonical remote branches, merge outstanding changes, resolve conflicts without regressing user requirements, test the combined tree, and fetch again immediately before publication. Do not release from main alone without checking colleagues’ branches.

## Editorial release initialization budget (24 December 2026)

Editorial releases accumulate daily. Initialization now reads the small release ledger once before checking the content batches, instead of making a separate sequential lookup for every batch. The three guarded historical artwork/longform migrations retain their own checks. All insert-once writes and exact-body migration guards remain unchanged.

With the 73-record reviewed catalog and a fully applied ledger, a local instrumented run measured 15 database execute calls before consolidation and four afterward, with zero write batches on rerun and an archived staff revision preserved. The regression test enforces a four-read completed-ledger budget and unchanged records. These are database API-call counts, not remote cold-start latency, field Web Vitals, traffic capacity or dollar savings. Evidence: `content/performance/2026-12-24-ledger-budget.json`. Missing releases still run their reviewed migrations; never skip initialization to make this measurement look faster.
