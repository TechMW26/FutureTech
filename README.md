# MW Futuretech Website

[MW Futuretech](https://www.mwfuturetech.com/) is a Mushroom World Group company building software, AI and connected products. Explore the [product portfolio](https://www.mwfuturetech.com/work), [technology journal](https://www.mwfuturetech.com/insights) and [Aviraj Sharma’s Director profile](https://www.mwfuturetech.com/director/aviraj-sharma).

Search and editorial maintenance: [SEO operations](./docs/seo-operations.md).


A high-performance, immersive single-page application (SPA) for **MW Futuretech**, built with **React 19 + Vite**, and hosted on **Vercel**.

The site combines a liquid-glass design system, full 3D hero sections rendered with **React Three Fiber (Three.js)**, smooth Lenis scroll, serverless AI search, and a strict multi-tier responsive layout — all optimized for fast initial paint and low mobile power draw.

> **Full developer documentation lives in [`/docs`](./docs).** Start with [Architecture](./docs/architecture.md) and [Getting Started](./docs/getting-started.md).

---

## ✨ Highlights

- **3D hero scenes** — GLB models rendered via React Three Fiber with a shared _Silver_ lighting profile, meshopt-compressed, and served through a Cache Storage + blob-URL pipeline.
- **Liquid Glass design system** — a single shared glass/refraction surface used for all buttons, cards, headers, FABs and floating panels.
- **Light / dark themes** — toggled via a floating sun↔moon FAB (bottom-left), driven by `data-theme` on `<html>`.
- **Route-scoped page transitions** — cross-fade between routes with a dedicated route-switch overlay.
- **Serverless AI search** — `/api/ai-search` (Vercel serverless function) with local preset answers and a tightly limited, opt-in Gemini fallback.
- **Strict responsiveness** — every component is responsive across desktop, tablet, mobile and small-phone breakpoints.
- **Performance-first** — code-split vendor chunks, image preloading + decoding, model caching, and disabled shadows on all 3D meshes.

---

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server (with local API proxy for AI search)
npm run dev

# 3. Production build
npm run build

# 4. Preview the production build locally
npm run preview

# 5. Lint
npm run lint

# 6. Regenerate optimized WebP images for new PNGs in /public
npm run optimize:images
```

> **FAQ:** Preset questions work without any API key. See [Website management](./docs/website-admin.md) to configure the database, admin, and optional free-tier Gemini custom answers.

---

## 🗂 Where are the images & assets?

All static assets live in the **`/public`** directory and are referenced by absolute URLs (e.g. `/images/...`, `/footer/...`).

| Asset type                    | Location                                                                  |
| ----------------------------- | ------------------------------------------------------------------------- |
| Hero background images        | [`public/images/hero-backgrounds/`](./public/images/hero-backgrounds)     |
| Work hero images              | [`public/images/work-hero/`](./public/images/work-hero)                   |
| General illustrations / media | [`public/images/`](./public/images) (graffiti, satellite-bead, earth, FAQ) |
| Team member photos            | [`public/team/`](./public/team) (`.png` + `.webp` per member)             |
| Director photos & cards       | [`public/directors/`](./public/directors)                                 |
| Footer social / logo icons    | [`public/footer/`](./public/footer)                                       |
| Contact page media            | [`public/contact/`](./public/contact)                                     |
| Work/mockup screenshots       | [`public/mockup/`](./public/mockup)                                       |
| 3D models (meshopt `.glb`)    | [`public/models/`](./public/models)                                       |
| Sound effects                 | [`public/sounds/`](./public/sounds)                                       |
| Site icons / favicon          | `public/favicon.svg`, `public/favicon.png`, `public/icons.svg`            |

> **TL;DR — where are the PNGs?** They live under **`public/`** in the page-specific folders above. For most, an optimized **`.webp`** sibling also exists (the app points at the `.webp`). Regenerate WebP siblings with `npm run optimize:images`.
>
> 💡 In production, `public/` maps to the site **root** — so `public/images/hero-bg-home.webp` is referenced in code as `/images/hero-bg-home.webp`.

For the full asset map, conventions, and how to add a new image, see **[Assets & Images](./docs/assets-and-images.md)**.

---

## 🏗 Routes

| Route                      | Page                                     | 3D model / note                         |
| -------------------------- | ---------------------------------------- | --------------------------------------- |
| `/`                        | `HomePage`                               | Hero GLB model                          |
| `/work`                    | `WorkPage`                               | Scroll hero, mockup gallery (no footer) |
| `/news-events`             | `NewsEventsPage`                         | Tesseract model                         |
| `/about`                   | `AboutPage`                              | Coin model                              |
| `/contact`                 | `ContactPage`                            | —                                       |
| `/director/:directorname`  | `DirectorPage`                           | Director profile                        |
| `/spade`                   | `SpadeClonePage`                         | Standalone clone (no header/loader)     |
| `/services`                | ⇢ redirects to `/news-events`            | —                                       |

See **[Routing & Pages](./docs/routing-and-pages.md)** for details.

---

## 🧱 Tech Stack

- **React 19** + **React Router v7** (`react-router-dom`)
- **Vite 8** (build, dev middleware, API proxy)
- **Three.js** + **@react-three/fiber** + **@react-three/drei** (3D)
- **GSAP** & **Motion** (animations)
- **Lenis** (smooth scrolling)
- **cobe** (globe), **lottie-react** (animations), **lucide-react** (icons)
- **Tailwind CSS** + **PostCSS** (utility styling)
- **Sharp** (image optimization script)
- **Vercel** serverless functions for AI search (`/api`)

---

## 📚 Documentation Index

| Doc                                                      | Covers                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------- |
| [Getting Started](./docs/getting-started.md)             | Prereqs, install, env vars, running, building                 |
| [Architecture](./docs/architecture.md)                   | High-level structure, data flow, key files                    |
| [Assets & Images](./docs/assets-and-images.md)           | **Where images live**, formats, adding new assets, optimization |
| [3D Model Pipeline](./docs/3d-model-pipeline.md)         | Adding a model end-to-end, lighting profile, caching          |
| [Routing & Pages](./docs/routing-and-pages.md)           | Routes, page shells, transitions, adding a page               |
| [Styling & Theming](./docs/styling-and-theming.md)       | CSS variables, themes, liquid-glass system, responsiveness    |
| [API & Deployment](./docs/api-and-deployment.md)         | AI search API, env, Vercel deploy, rewrites                   |
| [Debugging & Troubleshooting](./docs/debugging.md)       | Common issues and fixes                                       |

---

## 📄 License

Private project. © MW Futuretech.
## Engineering reading — 15 December 2026

Reviewed notes from MW Futuretech Editorial, each with worked examples and primary references:

- [A webhook retry should not become a second business action](https://www.mwfuturetech.com/news-events/webhook-inbox-replay-safe-processing)
- [Map the reader’s destination before changing a URL](https://www.mwfuturetech.com/news-events/url-migration-map-before-redirects)
- [An important email should make sense without its layout](https://www.mwfuturetech.com/news-events/transactional-email-readable-without-layout)
- [Deletion is a workflow, not a disappearing row](https://www.mwfuturetech.com/news-events/data-retention-deletion-workflow-evidence)
- [A feature flag needs a fallback and an exit plan](https://www.mwfuturetech.com/news-events/feature-flag-rollout-state-and-removal)
- [Test the shipped journey, not just the new lockfile](https://www.mwfuturetech.com/news-events/dependency-updates-test-the-shipped-path)
- [A restore test should end with usable business work](https://www.mwfuturetech.com/news-events/backup-restore-business-workflow-rehearsal)
- [The next page needs an ordering contract](https://www.mwfuturetech.com/news-events/pagination-ordering-changing-record-lists)

## Engineering reading — 16 December 2026

Practical interface and reliability guides from MW Futuretech Editorial:

- [A booking needs a shared moment, not just a time label](https://www.mwfuturetech.com/news-events/appointment-time-zone-contract)
- [A familiar number still needs its unit and meaning](https://www.mwfuturetech.com/news-events/localized-numbers-units-product-contract)
- [Signing out should end the session’s authority](https://www.mwfuturetech.com/news-events/logout-session-revocation-shared-devices)
- [An API schema change needs a consumer-side review](https://www.mwfuturetech.com/news-events/api-schema-change-client-compatibility)
- [A browser update should protect unfinished work](https://www.mwfuturetech.com/news-events/service-worker-update-unsaved-work)
- [Search permissions must survive indexing and replay](https://www.mwfuturetech.com/news-events/search-index-permission-change-lifecycle)
- [A reliability percentage needs an honest denominator](https://www.mwfuturetech.com/news-events/service-objectives-denominator-user-journey)
- [A chart needs an explanation people can inspect](https://www.mwfuturetech.com/news-events/chart-summary-data-table-equivalent)


### Engineering reading — 18 December 2026

- [Font fallback metrics and a readable first view](https://www.mwfuturetech.com/news-events/font-fallback-metrics-before-brand-animation)
- [Query plans before additional database indexes](https://www.mwfuturetech.com/news-events/query-plan-before-another-database-index)
- [Checksum manifests and the limits of integrity evidence](https://www.mwfuturetech.com/news-events/checksum-manifest-file-integrity-boundary)
- [Complete product video captions and transcripts](https://www.mwfuturetech.com/news-events/product-video-captions-transcript-complete-message)


### Engineering reading — 19 December 2026

- [A working preview is not a completed domain handover](https://www.mwfuturetech.com/news-events/domain-handover-dns-alias-readiness)
- [Cancelling a progress dialog does not undo a server job](https://www.mwfuturetech.com/news-events/cancel-batch-jobs-partial-effects)
- [A device command needs a reported result, not a green send button](https://www.mwfuturetech.com/news-events/device-command-requested-reported-state)
- [An office map should remain useful when location permission is denied](https://www.mwfuturetech.com/news-events/office-location-map-permission-fallback)
- [A local draft needs a recovery contract, not just a Saved label](https://www.mwfuturetech.com/news-events/browser-draft-recovery-storage-quota)
- [Spreadsheet exports need a literal-text boundary](https://www.mwfuturetech.com/news-events/spreadsheet-export-literal-text-boundary)
- [Delivery evidence and human acknowledgement are different states](https://www.mwfuturetech.com/news-events/notification-delivery-human-acknowledgement)
- [A browser worker still needs an interaction contract](https://www.mwfuturetech.com/news-events/browser-worker-results-responsive-interface)


### Engineering reading — 21 December 2026

- [A theme needs a meaning contract, not just a palette](https://www.mwfuturetech.com/news-events/semantic-color-tokens-theme-contrast)
- [Conditional requests need a clear representation owner](https://www.mwfuturetech.com/news-events/conditional-requests-representation-ownership)
- [The visible page and the ready interaction are different milestones](https://www.mwfuturetech.com/news-events/server-html-hydration-interaction-gap)
- [An import preview should account for every row](https://www.mwfuturetech.com/news-events/import-preview-row-reconciliation)
- [Timeouts need an owner for the complete request](https://www.mwfuturetech.com/news-events/request-deadline-budget-upstream-calls)
- [Responsive images need a contract with the layout](https://www.mwfuturetech.com/news-events/responsive-images-candidate-layout-contract)
- [A traffic map should show the limits of its evidence](https://www.mwfuturetech.com/news-events/traffic-geography-uncertainty-map)
- [Keyboard shortcuts should respect the input they do not own](https://www.mwfuturetech.com/news-events/keyboard-shortcuts-editing-composition)


### Engineering notes — 22 December 2026

- [A discovery inventory needs a publication lifecycle](https://www.mwfuturetech.com/news-events/discovery-inventory-publication-lifecycle) — Separate publication, public delivery, sitemap membership and indexing evidence through a practical journal review.
- [A live event stream needs a recovery contract](https://www.mwfuturetech.com/news-events/event-stream-reconnect-replay-contract) — Design snapshot boundaries, replay, duplicate handling and honest recovery states for a proposed service queue.
- [Reordering should work beyond the drag gesture](https://www.mwfuturetech.com/news-events/reorder-controls-beyond-dragging) — Define equivalent controls, stable focus, draft orders and conflict recovery for a proposed editorial collection.
- [A share preview is a small public promise](https://www.mwfuturetech.com/news-events/share-preview-publication-contract) — Review titles, cover delivery, server HTML and external cache boundaries without overstating what platforms display.
