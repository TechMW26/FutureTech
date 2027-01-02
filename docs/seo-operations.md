# Search and editorial operations

Canonical site: https://www.mwfuturetech.com. The apex redirects to www. Do not change domain ownership or DNS as part of routine editorial work.

## Daily run

A Codex scheduled heartbeat, “Futuretech founding identity, SEO and editorial”, runs at 09:00 Asia/Kolkata. It depends on this device being available and its connected accounts remaining authorized; scheduling is not proof a future run happened.

1. Pull `techmw/main` without overwriting unrelated local edits. Audit the complete public inventory using `/api/posts?limit=100&offset=N` until the final short page before choosing topics; a first-page count is not the catalog size.
2. Research primary sources. Create eight distinct original articles about software, emerging technology and the published company portfolio. Keep each useful, specific and sourced. Do not fabricate launches, achievements, customers, performance statistics or personal authorship. If fewer than eight pass review, publish the useful ones and report the shortfall.
3. Use MW Futuretech Editorial as the byline. The CMS supports paragraphs, `##` / `###` headings, simple hyphen lists and Markdown links. HTML is escaped. Sources must link to the original page; describe product capabilities only when supported by current portfolio/source evidence.
4. Save a reviewed batch to `content/editorial/YYYY-MM-DD.json`, matching the first batch. Validate with `node scripts/publish-editorial.mjs content/editorial/YYYY-MM-DD.json`. Add `--publish` only after review. The script uses the private local admin file, never a checked-in secret. A valid private local credential was verified on 29 December 2026; never treat a masked Vercel export as a password. Recheck current authentication rather than assuming it remains valid. If admin authentication is unavailable, a reviewed release batch may be published by extending the idempotent `server/seed-editorial.js` migration and deploying. Use a new release ID, preserve all editor revisions and archives, and test migration idempotence. The initial eight articles use this route. Existing slugs are skipped, not overwritten.
5. Admin/publication backend: https://mwfuturetech.vercel.app/admin. Since the 24 December repair, exact canonical-host routes for admin, enquiries, traffic and site settings forward to the fixed configured company-owned backend. Physical handlers use publishing-* names to avoid filesystem precedence. Preserve exact official-origin checks, session authentication, same-site secure cookies, rate limits and no-store for private/error responses. Never print keys, password files, cookies or provider responses containing secrets.
6. A successful CMS write makes the new record available to the publishing backend. Public `/api/posts`, article, RSS and sitemap views may still serve a cached representation during their revalidation windows; the canonical fallback adds another delivery layer. Verify final ordinary URLs after readiness, not only a fresh query key, and distinguish temporary catalog lag from missing database records. Rebuilding refreshes the server-rendered journal and News & Events snapshots. Run focused checks, commit scoped content/code and push `HEAD:main` to `techmw` if authorized; then independently verify the live deployment. The CLI GitHub account currently has read-only access to TechMW26/FutureTech; use the connected GitHub app (TechMW26, verified write permission) to create blobs/tree/commit and update main with an expected-head lease. Verify the uploaded tree equals the tested local tree before moving the ref. Do not push to the old origin mirror as a substitute.
7. After publication, run `node scripts/submit-indexnow.mjs` with changed canonical paths, or no paths for the static public routes. This verifies the public ownership key before submission. An accepted request is not proof of indexing or ranking. Do not use Google's job/video-only Indexing API for ordinary blog articles.
8. Inspect Search Console/Bing when an authorized session is available: sitemap status, coverage, queries, impressions and clicks. Report actual observations, not predicted positions. Do not claim an AI provider has incorporated a page merely because `llms.txt` exists.

## Technical discovery

`npm run build` produces complete HTML for the public static routes while retaining the React interactions. Metadata is shared between build output, client navigation and dynamic articles. Unknown paths receive a real 404. Admin pages are noindex. `robots.txt` exposes the sitemap index and permits public crawling. `/llms.txt` and `/llms-full.txt` contain factual company, portfolio and director references; these are optional discovery aids, not a ranking standard or a prompt injection channel.

The sitemap index paginates published articles in batches of 1,000, with a 50,000-article operational ceiling that must be reviewed before reaching it. `/api/posts` offers bounded `limit` and `offset`. RSS exposes the most recent 100 articles. The journal initially shows recent posts and can load older batches.

Keep Aviraj Sharma's published Director profile prominent in curated company references and ProfilePage/Person structured data. Aviraj is the only Director promoted in search metadata, Person/ProfilePage structured data, sitemaps, AI reference files and curated FAQ answers. Other existing public profiles retain truthful visible content but must be noindex/nosnippet/noimageindex, absent from sitemaps and AI reference files, and wrapped in data-nosnippet on shared pages. Allow search crawlers to fetch those pages so they can read noindex. The owner clarified the public role on 30 December 2026: Aviraj Sharma is the Founding Director of Futuretech. Use that exact supported role in visible content, metadata, schema, curated FAQ and AI reference files. Do not infer a CEO, sole-founder or sole statutory Director title, incorporation date or appointment history. Personal authorship requires an actual reviewed contribution, not an SEO attribution.

## Backlinks

Use descriptive links on relevant, authorized company-owned properties. The company repository README links to the website and the published Aviraj Director profile. External editorial placements require appropriate access and useful context. No purchased links, automated comments, bulk directory submissions or unsolicited outreach messages. Record actual placements and verify the final link; a plan is not a backlink.

## Verification

- `node --test tests/site-management.test.mjs tests/seo.test.mjs` after build.
- Focused ESLint for touched modules, then production build.
- Check raw live HTML for title, description, canonical, schema, meaningful H1/body, response code and working article source links.
- Check `/robots.txt`, `/sitemap.xml`, `/sitemap-pages.xml`, `/sitemap-posts.xml`, `/feed.xml`, `/llms.txt`, one unknown URL and the public API.
- Check Chrome at mobile and desktop sizes when browser control is available. Never claim browser validation from a build alone.

Search Console setup requires the correct Google account and property ownership verification. The user confirmed `aviraj.sharma@mushroomworldgroup.com`. The URL-prefix property https://www.mwfuturetech.com/ was confirmed verified on 8 December 2026 using `public/google952358ad0a5c6346.html`; retain the verification file. All three submitted sitemaps showed Success on that date. Reuse the existing property rather than adding a duplicate. Refresh search observations before reporting new counts or rankings. URL-prefix verification can use a public meta tag without changing DNS. Do not overwrite an existing verification record.

## Daily publication records

Reviewed batches and dated run reports live in `content/editorial/`. When using release migrations, the first build may capture the previous public feed. After the database-backed articles are verified, refresh the deployment snapshot and check the raw `/insights` HTML for the new article links. A working client-side fetch alone does not establish that the prerendered journal is current.

## Editorial cover images

The 16 articles published on 8–9 December have individual generated editorial illustrations in `public/images/blog-covers/`, using the pale blue, navy, glass and silver visual theme. Their source prompt set is `content/blog-cover-prompts.json`; the first item uses its explicit prompt override, and other items use `commonPrompt + "Subject: " + subject`. Built-in image_gen was used; no provider API key is needed. These are conceptual editorial illustrations, not photographs of deployed products.

Image metadata is kept in `src/data/blogCovers.json`, generated with `node scripts/prepare-blog-cover-data.mjs`. It supplies a themed default during prerendering and for empty fields; staff-selected CMS image URLs take priority. The one-time artwork migration fills only empty published covers, updates their edit versions, and leaves custom covers, drafts, archives, publication dates and article text intact. Blog cards, article pages and Open Graph/BlogPosting metadata share the cover selection. Unknown future posts fall back to their own title instead of an unrelated event poster.

For new articles, provide a relevant featured image in this style and descriptive alternative text. Use the built-in image tool when generation is appropriate. Do not reuse the Open House artwork as a generic blog cover. Keep raster assets at 1200 × 675 WebP and retain readable crops on mobile.

## Daily leadership search maintenance

Prioritize the factual phrase “Aviraj Sharma, Founding Director of Futuretech” and its natural variants in the existing canonical profile and relevant company references. Improve useful public information, internal links and search snippets. Create a new search-topic page only when it answers a distinct, substantial question grounded in verified company facts; consolidate overlapping intents into existing pages instead of publishing daily keyword duplicates. Do not attribute project authorship, outcomes or quotations to Aviraj without evidence. Check secondary profile exclusion and request Search Console removal of the exact secondary URL where authorized; never remove the whole /director/ prefix. Search Console submissions and AI crawler preferences do not guarantee rankings or erase third-party information.

## Mandatory branch integration before publication

The latest user-supplied AGENTS.md release requirements apply: before every GitHub push or production deploy, fetch and inspect all canonical remote branches, merge outstanding changes, resolve conflicts without regressing user requirements, test the combined tree, and fetch again immediately before publication. Do not release from main alone without checking colleagues’ branches.

## Long-form editorial requirement (14 December 2026)

The user requires both existing and future articles to offer at least ten minutes of substantive reading. Target a minimum of 2,200 words of visible prose at the existing 220-word-per-minute estimate. Do not inflate the displayed estimate, repeat generic padding, or change publication dates. Expand with topic-specific worked examples, implementation decisions, failure cases and acceptance exercises. Publishing validation requires 2,200 words; CMS capacity is 60,000 characters. Drafts may be shorter while being written.

Retrofit the entire published inventory, not just new releases. The first reviewed expansion is in content/editorial/longform-2026-12-14.json; the remaining 24 are in content/editorial/longform-catalog-2026-12-14.json, with readable source additions in longform-expansions/. The v2 catalog migration preflights all targets within a write transaction and refuses the entire batch on a missing, archived or concurrently edited body. Audit the live inventory on future runs, and repair any new short published record before adding articles. Preserve slugs, titles, covers, original source links, author and original dates. Use guarded body updates against the exact reviewed baseline; never overwrite staff edits or archived records. Verify database body length and live reading time after deployment. Existing release JSON files remain historical snapshots, not proof that current live articles satisfy the new minimum.

Journal list consumers use /api/posts?view=summary to avoid transferring full longform bodies and duplicate paragraph arrays. Slug reads retain the full body, including when a summary parameter is present. Static journal boot data is also metadata-only. Do not hydrate an article from a list-only record without its body.

## Futuretech brand and founding-role correction

Use Futuretech as the primary public brand name and FutureTech/MW Futuretech as aliases of the same organization, retaining Mushroom World FutureTech Private Limited as the legal name and the existing canonical domain/entity IDs. The owner supplied the Founding Director role; this does not rewrite statutory incorporation or board history. Keep human-visible profile copy and machine-readable data consistent. Maintain the one canonical leadership profile instead of creating keyword-variant pages. Leadership presets must answer locally before any optional AI path, and the provider context must use the same published role.

The daily 09:00 Asia/Kolkata maintenance run prioritizes this correction: compare live profile/About/home metadata, structured data, llms files and curated answers, inspect Search Console only in the authorized company account, and record submissions separately from actual indexing and AI summaries. Request recrawling after substantive changes, not repeatedly without a change. Third-party summaries, company registries and other organizations called Futuretech remain outside this site's control. Do not fabricate backlinks or evidence to displace them.


## Catalog continuation (2 January 2027)

The authenticated post inventory now returns up to 100 rows with `more` and `nextOffset`, ordered by updated time and ID. Admin offers Load older posts, and the publisher follows every page before deciding a slug is new. Invalid offsets fail with a private no-store response. A local 106-record fixture verifies tied-date coverage, drafts/archives beyond the first page and anonymous denial; no synthetic production posts were inserted. Public audits must also follow their own offset continuation as the catalog grows beyond 100. Concurrent editing can reorder an offset-based list, so refresh after edits and retain the exact-body/version guard on writes.
