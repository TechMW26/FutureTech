# Website management

Open `/admin`. The database-backed admin includes a searchable contact/summit inbox with status management, a blog/event editor, traffic reports and website settings.

## Production configuration

Set server-only environment variables on the Vercel project serving the intended domain:

- `TURSO_DATABASE_URL`: dedicated remote libSQL URL.
- `TURSO_AUTH_TOKEN`: read/write token for that database.
- `MWFT_ADMIN_PASSWORD`: unique high-entropy password, at least 16 characters. Store in a password manager.
- `GEMINI_API_KEY`: key from a verified Google Free tier project with no billing account.
- `FAQ_AI_ENABLED=true`: opt-in after verifying the Google project tier. Omit or set `false` to disable all AI calls.

No DeepSeek or Groq key is used. Remove legacy keys in **all Vercel environments and projects**, and revoke unused provider keys. New deployments are required for environment changes. Older immutable deployments may retain their former environment; retiring a provider key prevents its use there too.

Tables initialize automatically. Existing lead/settings/session tables are preserved. No sample articles are published automatically.

## Submissions

Contact and summit forms save to the `leads` table with idempotent request IDs. The inbox supports source, status and text filters, pagination, and New / In progress / Closed statuses. A form reports success only after a database write. Login is rate limited, sessions are server-side, and mutations reject cross-origin requests.

## Blog publishing

Create a draft with title, unique URL slug, category, summary, plain-text article, and optional cover image and alt text. Preview before selecting Published and saving. Published posts populate News & Events and have dedicated `/news-events/:slug` pages. Draft/archived posts are excluded from the public API. Archiving is reversible. A version check prevents silently overwriting a newer edit.

## FAQ cost controls

Preset and recognized website questions answer locally in the browser, with matching server-side behavior for direct API requests. Only explicitly manual, relevant, unrecognized questions can call Gemini 3.5 Flash-Lite. No tools, search grounding, chat history, paid-provider fallback, or automatic retries are used.

Shared database quotas enforce 3 custom requests per signed session per 24 hours, 10 per IP per 24 hours, 2 globally per minute, and 30 globally per UTC day. Limits reserve quota before dispatch. Answers cache for 24 hours. A non-successful provider response opens an hour-long shared cooldown. Missing secrets/database or exhausted provider quota returns a website answer. Application quota exhaustion returns 429 and Retry-After. Free tier status must remain unchanged in Google; app limits cannot prevent billing if an administrator later enables a paid Google tier.

## Traffic

A lightweight route observer sends one pageview after an 800ms dwell, with event deduplication. Reports cover 7/30/90 days and show page views, browser-tab sessions, countries, daily trends, city/region geography, pages, referring domains and device categories. UTC dates are used. IP geography comes only from Vercel hosting headers; local requests have Unknown locations. The SVG map uses public-domain Natural Earth land shapes.

No raw IP addresses, full referrer URLs, query strings, GPS location or enquiry content are saved to traffic records. Session IDs are hashed server-side. Tracking respects DNT/GPC, excludes admin and known bots, and keeps a rolling 90 days. Reports begin with deployment, not retrospectively. Unknown geography is retained in the table. Refresh reports on demand.

## Local checks

Use `.env.local` with `TURSO_DATABASE_URL=file:/absolute/path/outside/repository/site.db` and a test admin password, then `npm run dev`.

Run `node --test tests/site-management.test.mjs`, focused ESLint, `npm run build`, and responsive browser checks. Before release verify the target domain's project ownership, configuration names without displaying values, successful deployment SHA, unauthenticated admin rejection, a real persisted test enquiry, blog draft/public lifecycle, traffic arrival and a custom Gemini answer. Keep production QA leads clearly labelled.

The FAQ usage tab shows the server gate, configured-key presence, daily request reservations and provider HTTP failures, without exposing secrets. Custom AI can be paused in Website settings. After fixing configuration, an administrator can clear a failed-provider cooldown; this never resets visitor or global quotas.
