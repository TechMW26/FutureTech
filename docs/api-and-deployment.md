# API and deployment

Serverless Node functions under `/api` are also mounted by Vite's local development/preview middleware.

| Endpoint | Access | Purpose |
| --- | --- | --- |
| POST `/api/ai-search` | Public, bounded | `{query, manual}`; published answers first, opt-in Gemini for manual custom questions |
| POST `/api/enquiries` | Public, rate limited | Persist contact/summit forms with idempotency |
| GET/POST `/api/admin` | Password + server session | Inbox, settings, post publishing and traffic reports |
| GET `/api/posts` | Public | Published posts only; optional `?slug=` |
| POST `/api/traffic` | Public, rate limited | Deduplicated pageviews and hosting geography |
| GET `/api/site-settings` | Public | Sanitized website configuration |

See [Website management](website-admin.md) for environment variables, quotas, data retention and publishing instructions. Secrets must never use a `VITE_` prefix. API responses are not cached by browsers.

Build with `npm run build`, output `dist`, framework Vite. Push to the connected production branch or deploy the explicitly linked Vercel project. After changing variables, redeploy. Independently verify that the intended custom domain uses the same project and release. A successful GitHub push or a different project's deployment is not proof that the custom domain has the required secrets.

Use `node --test tests/site-management.test.mjs` for isolated API/database checks. Then verify browser rendering and the live routes. The test database is temporary and never touches production.
