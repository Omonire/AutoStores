# AutoStore

**Discover. Connect. Trade.**

A modern multi-vendor marketplace for buyers, students, independent sellers, small businesses and established stores. Buyers discover products and contact sellers directly. Sellers open a storefront, publish listings, manage enquiries and optionally use promotions and Premium AI Insights.

This build turns the preliminary project documentation into a working full-stack app.

## What is included

- **Public marketplace:** homepage with search, categories, featured products, recent listings, seller highlights, promotions and footer; Explore page with full-marketplace search, filters, sorting and pagination; expandable category pages; product detail pages with image gallery, related products and reporting; seller storefronts; About, Contact, Help Centre, Terms and Privacy pages.
- **Onboarding:** three-step walkthrough (Discover, Sell, Connect) with Skip, Continue, progress dots, final Get Started action, keyboard arrows, mobile swipe and completion memory. It can be replayed from the footer, account page or Help.
- **Accounts:** buyer and seller registration, login, logout, password recovery with one-time reset links, account settings and password change. Passwords are hashed with PBKDF2-SHA256. Sessions use HTTP-only cookies.
- **Buyer journey:** search, filter, compare, view seller details, send an enquiry, report a listing, and open a free seller storefront from a buyer account.
- **Seller dashboard:** overview statistics, My Products (search, edit, pause, mark sold, relist, remove), Add Product with validated image uploads, Store Management (name, description, location, contact email, logo), Promotions, Buyer Enquiries, Sales & Expenses, AI Insights and Account Settings.
- **Premium AI Insights:** private manual sales and expense records, recorded revenue, product costs, other expenses, estimated profit, period comparison (30 or 90 days vs previous period), top and weak product performance, marketplace category trends, and plain-language recommendations. Clear disclaimers state that figures are estimates and that views/enquiries are not sales.
- **Monetization:** admin-managed advertisements with homepage, category and search placements plus impression/click statistics; seller promoted listings (Boost and Featured placement) clearly labelled as Sponsored; Premium seller subscription preview. Payments are simulated in this preview and no money is charged.
- **Admin dashboard:** overview, users and sellers (roles, suspension, Premium access), listings moderation, category management (two levels), reports and moderation notes, advertisements, promotions, subscriptions, contact messages, platform settings and an audit log of sensitive actions.
- **Brand and UI:** Manrope + Inter, Midnight Navy `#101B2D`, Deep Slate `#263A52`, Champagne Gold `#C6A66B`, Warm Ivory `#F5F1E8`, Slate Grey `#64748B`, Dark Gold `#80602F`; light and dark themes; responsive phone, tablet and desktop layouts; accessible focus states and labels.
- **Security:** role-based access (buyer / seller / admin), server-side validation, rate limiting on auth, media, enquiries, reports and contact, secure image validation, same-origin checks for writes, private seller financial records and admin audit logging.

## Stack

- **Frontend:** React + TypeScript + Vite, React Router, Lucide icons.
- **Backend:** Hono running as a Cloudflare Worker.
- **Database:** Cloudflare D1 (SQLite).
- **Media storage:** Cloudflare R2 (product images, store logos, ad creative).
- **Hosting:** Freebuff Sites (Worker + static assets + D1/R2).

The worker bundles all API routes and serves the built single-page app. Source is organised as:

```
src/                 React app (pages, components, styles)
worker/              Hono API, schema, seed data and helpers
public/seed/         Seeded product images
worker/schema.ts     D1 schema
worker/seed.ts       Demo data and demo accounts
worker/index.ts      API routes
```

## Local development

Requirements: Node.js 20+, npm.

```bash
npm install
npm run build       # builds dist/client and dist/worker.js
npm start           # wrangler dev on http://localhost:3003 with local D1/R2
```

The local worker creates the schema and seeds demo data on the first API request. Wrangler stores local D1/R2 data under `.wrangler/`.

For frontend HMR during UI work, run `npm run dev` (Vite on port 5173) alongside a worker on 8787; `/api` is proxied there.

Type-check the frontend:

```bash
npm run typecheck
```

## Demo accounts (preview mode)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@autostore.test` | `Admin123!` |
| Premium seller | `nova@autostore.test` | `Seller123!` |
| Buyer | `buyer@autostore.test` | `Buyer123!` |

Other seeded seller accounts use `Seller123!`: `lagos@autostore.test`, `hearth@autostore.test`, `circuit@autostore.test`, `pulse@autostore.test`, `pageturn@autostore.test`, `glow@autostore.test`.

These are demo credentials for the preview. Change them and turn off **Preview mode** in Admin → Platform settings before a real launch.

## Deploying to Freebuff Sites

1. Build with `npm run build`. This produces `dist/worker.js` and `dist/client/`.
2. Deploy with a Sites manifest (`entrypoint: dist/worker.js`, `assetsDirectory: dist/client`, `spa: true`, `compatibilityDate` set) to the site with `DB` (D1) and `FILES` (R2) bindings attached.
3. The worker creates tables and seeds demo data on first API request.

The site is deployed to Freebuff Sites; the same code is committed to `Omonire/AutoStores`.

## Preview limitations and next decisions

The preliminary document lists several decisions that are not final. This build makes safe preview choices:

- **Payments:** buyer/seller payments happen outside AutoStore, as specified. Promotion and Premium “payments” are simulated and clearly labelled; no real charge is made.
- **Email:** password recovery supports an optional `RESEND_API_KEY` secret (Resend API). Without it, preview mode shows the one-time reset link on screen. Connect an email provider and turn off preview mode before launch.
- **AI:** AutoStore AI Insights uses rule-based analysis over seller-entered records and aggregated marketplace engagement. It produces plain-language recommendations without sending private financial data to an external AI provider. An LLM provider can be added later.
- **Product AI/advanced payments/delivery tracking/ratings:** these are future expansion items in the document and are intentionally not in this release.
- **Demo data:** seeded listings, stores, reports, ads, sales and expenses exist so every screen is useful immediately. Clear or replace them for production.
- **Currency:** prices are displayed in the currency set in Admin → Platform settings (default USD). Changing the display currency does not convert existing numeric prices.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/recover`, `POST /api/auth/reset`, `PATCH /api/auth/account`, `POST /api/auth/become-seller`
- `GET /api/home`, `GET /api/settings`, `GET /api/categories`, `GET /api/products`, `GET /api/products/:id`, `POST /api/products/:id/enquiry`, `GET /api/stores`, `GET /api/stores/:key`, `GET /api/ads`, `POST /api/ads/:id/event`, `POST /api/contact`, `POST /api/reports`
- `POST /api/media`, `GET /api/media/*`
- Seller: `/api/seller/overview`, `/api/seller/products` (+ `/:id`, `/:id/status`, `/:id/promote`), `/api/seller/promotions`, `/api/seller/enquiries`, `/api/seller/store`, `/api/seller/sales`, `/api/seller/expenses`, `/api/seller/insights`, `/api/seller/subscription`
- Admin: `/api/admin/overview`, `/api/admin/users`, `/api/admin/products`, `/api/admin/categories`, `/api/admin/reports`, `/api/admin/ads`, `/api/admin/promotions`, `/api/admin/subscriptions`, `/api/admin/messages`, `/api/admin/settings`, `/api/admin/audit-logs`

## Estimated profit formula

```
Estimated Profit = Recorded Revenue − Product Costs − Other Expenses
```

Only seller-entered completed sales count as recorded revenue. Listing views and enquiries are interest signals and are never presented as sales. Each seller can only read their own private financial records.

---

AutoStore — preliminary builder preview. The project direction may be refined before a final production launch.
