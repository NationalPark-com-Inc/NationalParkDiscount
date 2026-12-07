# Phase 1: Foundation and Storefront Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the old pass-model app with the NationalParkDiscounts.com storefront (home, parks, towns, categories, deal listing and deal detail) reading a full marketplace schema in Postgres, seeded with clearly labeled sample deals, in the sister sites' design.

**Architecture:** Next.js App Router, server-rendered pages. Server code reads Postgres directly through `postgres` (porsager) using `DATABASE_URL` (Supabase's connection string in production; a throwaway local Postgres in tests). One SQL migration defines the whole MVP schema with row-level security; a generated `supabase/seed.sql` loads parks (64, from the camp repo), towns, categories and sample deals. No checkout in this phase: the purchase panel works but Buy is disabled.

**Tech Stack:** Next.js 16, React 19, TypeScript 5.9, `postgres` 3.x, Vitest, Postgres 16, `@fontsource-variable/newsreader`, `@fontsource-variable/schibsted-grotesk`.

**Spec:** `docs/superpowers/specs/2026-12-07-nationalparkdiscounts-mvp-design.md`

## Global Constraints

- Name everywhere: **NationalParkDiscounts.com**; wordmark `NationalPark<em>Discounts</em>.com`, "Discounts" gold italic. No badge logo; delete `public/logo*.png`.
- Design tokens, type scale, buttons and masthead/footer structure copied from `NationalPark_summerCamp/src/styles/global.css` and `src/layouts/Base.astro`.
- Money is integer cents end to end; format only at render.
- Savings shown = `regular − deal`; percent is **rounded down** so we never overstate (85→65 shows 23%, not the brief's 24%) **[call]**.
- No fabricated ratings, reviews, sales counts, stock or urgency anywhere, including JSON-LD.
- Every sample merchant/deal has `is_sample = true`; sample deals show a "Sample offer" tag and can never be bought; a site banner shows while any active sample deal exists.
- Private paths (`/checkout`, `/orders`, `/v/`, `/account`, `/business`, `/admin`) are `noindex` and disallowed in robots.txt.
- URLs: trailing slash; parks `/parks/<park-slug>/` using camp slugs; towns `/towns/<town>-<state>/`; categories slugs below.
- Footer carries "Not affiliated with or endorsed by the National Park Service."
- Categories (slug → label, display order): `things-to-do` Things to Do & Adventures; `tours-experiences` Tours & Experiences; `dining-drinks` Dining & Drinks; `attractions-entertainment` Attractions & Entertainment; `shopping` Shopping; `rentals-camping` Rentals, Camping & RVing.
- Launch parks: `yellowstone`, `grand-teton`. Launch towns: `west-yellowstone-mt` (Yellowstone), `gardiner-mt` (Yellowstone), `cody-wy` (Yellowstone), `jackson-wy` (Grand Teton, Yellowstone), `red-lodge-mt` (Yellowstone).

## Review Focus

1. A park or town with no live deals (62 of 64 parks) → friendly "deals coming" page with links to launch parks and the camp/blog sites, `noindex`, left out of the sitemap; unknown slug → 404.
2. Deal that has ended, is paused, or whose merchant isn't approved → not listed; its URL shows a clear "no longer available" page (`noindex`, related deals) rather than a 404 or a buyable panel.
3. Option sold out while others remain → that option disabled and marked "Sold out"; every option sold out → whole deal shows sold-out state.
4. Garbage query strings on `/deals/` (`?sort=bogus&category=nope&park=x`) → ignored, page renders unfiltered with 200.
5. Bad data entry: deal price ≥ regular price, zero or negative prices, sale end before start → rejected by database constraints, never rendered as a "saving".

---

## File structure

```
app/layout.tsx                 root layout: fonts, header, banner, footer
app/globals.css                camp tokens + shared classes
app/page.tsx                   home
app/deals/page.tsx             all deals, filters, sort
app/deals/[slug]/page.tsx      deal detail
app/parks/page.tsx             park index
app/parks/[park]/page.tsx      park landing
app/parks/[park]/[category]/page.tsx
app/towns/[town]/page.tsx      town landing
app/(info)/…                   for-businesses, how-it-works, help, terms, privacy
app/not-found.tsx, app/sitemap.ts, app/robots.ts
app/actions/signup.ts          email signup server action
components/site/               SiteHeader, SiteFooter, SampleBanner, Breadcrumbs
components/deals/              DealCard, DealGrid, DealFilters, PurchasePanel (client), SavingsTag, DealStatusNotice
components/media/Photo.tsx
components/EmailSignup.tsx
lib/money.ts                   cents formatting and savings
lib/db.ts                      server-only postgres client
lib/catalog/types.ts           Park, Town, Category, DealSummary, DealDetail, DealOption
lib/catalog/queries.ts         read functions below
lib/catalog/filters.ts         parse/validate /deals query params
lib/seo.ts                     metadata + JSON-LD builders
data/parks.json, data/photos.json, data/sample-catalog.ts
scripts/build-seed.ts          writes supabase/seed.sql
supabase/migrations/20261207000100_marketplace.sql
supabase/seed.sql              generated, committed
tests/db/harness.ts            starts a temp Postgres, applies auth stub + migration + seed
tests/db/auth-stub.sql         minimal auth schema, anon/authenticated roles
tests/**                       vitest specs
```

---

### Task 1: Clean slate and tooling

**Files:** Delete `components/*`, `lib/*`, `app/*` (except `icon.png`, `apple-icon.png` — regenerated later), `public/logo*.png`, `supabase/migrations/0001_init.sql`. Modify `package.json`, `.env.example`, `README.md`, `tsconfig.json`. Create `vitest.config.ts`, placeholder `app/layout.tsx`, `app/page.tsx`.

- [ ] Remove the pass-model code listed above.
- [ ] Add deps `postgres`, `server-only`, `@fontsource-variable/newsreader`, `@fontsource-variable/schibsted-grotesk`; dev deps `vitest`, `tsx`. Scripts: `test` → `vitest run`, `seed:build` → `tsx scripts/build-seed.ts`.
- [ ] `.env.example`: `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL=https://www.nationalparkdiscounts.com`, Supabase keys (unused this phase, documented).
- [ ] Rewrite README for the marketplace (what it is, run locally, where things live, phase status).
- [ ] Verify: `npm run typecheck` and `npm run build` succeed with a placeholder home page.
- [ ] Commit `chore: remove pass-model app, set up marketplace tooling`.

### Task 2: Database schema and test harness

**Files:** Create `supabase/migrations/20261207000100_marketplace.sql`, `tests/db/auth-stub.sql`, `tests/db/harness.ts`, `tests/db/schema.test.ts`.

**Interfaces — Produces:** `startTestDb(): Promise<{ sql: postgres.Sql; url: string; stop(): Promise<void> }>` (initdb in a temp dir on a free port, applies auth stub, migration and `supabase/seed.sql` when `{ seed: true }`).

Tables exactly as spec §6. Enums: `merchant_status (applied, approved, suspended)`, `deal_status (draft, pending_approval, active, paused, expired)`, `order_status (pending, paid, partially_refunded, refunded, disputed)`, `voucher_status (issued, redeemed, refunded, void)`, `member_role (owner, staff)`. Constraints: `deal_option.deal_price_cents > 0`, `regular_price_cents > deal_price_cents`, `inventory_cap is null or inventory_cap >= sold_count`, `sold_count >= 0`; `deal.sale_ends_at > sale_starts_at`; `deal.valid_until >= valid_from`; `redemption.voucher_id unique`; `voucher.code unique`, `voucher.token unique`; `stripe_event.id primary key`. Slugs unique per table. RLS enabled on every table; Phase 1 policies: `anon`/`authenticated` may select parks, towns, park_town, categories, and only *published* deals (status active, merchant approved) with their options, images, locations, parks, towns and merchant public profile. View `published_deal` encapsulates that rule.

- [ ] Write failing tests: migration applies cleanly; inserting an option with deal ≥ regular price fails; deal with sale end before start fails; a second redemption row for one voucher fails; as role `anon`, selecting from `merchant_member`, `order`, `voucher` returns zero rows / permission denied; as `anon`, a draft deal is invisible and an active deal of an approved merchant is visible.
- [ ] Run `npx vitest run tests/db/schema.test.ts` → FAIL (no migration).
- [ ] Write the auth stub, harness and migration.
- [ ] Run → PASS.
- [ ] Commit `feat(db): full marketplace schema with RLS`.

### Task 3: Seed data

**Files:** Create `data/parks.json` (copied from camp repo), `data/photos.json` + `public/photos/*` (copied, NPS public domain with credits), `data/sample-catalog.ts`, `scripts/build-seed.ts`, `supabase/seed.sql`, `tests/db/seed.test.ts`.

**Interfaces — Produces:** `SampleMerchant`, `SampleDeal` types in `data/sample-catalog.ts`; `buildSeedSql(): string`.

Sample catalog: 9 fictional merchants (names clearly invented, `is_sample`), ≥ 1 deal per launch town and per category, including the brief's Cody horseback deal with options 1-hour $85→$65, 2-hour $120→$89, half-day $200→$140; one deal with a sold-out option; one fully sold-out deal; one expired deal; one paused deal; one requiring advance scheduling.

- [ ] Failing test: seed loads; 64 parks; 5 towns linked as in Global Constraints; 6 categories; every merchant and deal `is_sample`; `published_deal` returns ≥ 9 rows and excludes the expired and paused deals; Cody horseback options match the brief prices.
- [ ] Run → FAIL. Implement catalog + script; run `npm run seed:build`. Run → PASS.
- [ ] Commit `feat(db): seed parks, launch towns, categories and labeled sample deals`.

### Task 4: Money and catalog queries

**Files:** Create `lib/money.ts`, `lib/db.ts`, `lib/catalog/{types,queries,filters}.ts`; tests `tests/unit/money.test.ts`, `tests/unit/filters.test.ts`, `tests/db/catalog.test.ts`.

**Interfaces — Produces:**
- `formatCents(cents: number): string` → `"$65"` for whole dollars, `"$64.50"` otherwise.
- `savings(regularCents: number, dealCents: number): { cents: number; percent: number }` (percent floored).
- `getSql(): postgres.Sql` (singleton from `DATABASE_URL`).
- `listParks(sql)`, `getPark(sql, slug)`, `listLaunchParks(sql)`, `getTown(sql, slug)`, `listTowns(sql)`, `listCategories(sql)`, `getCategory(sql, slug)`
- `listDeals(sql, f: DealFilter): Promise<DealSummary[]>` where `DealFilter = { park?: string; town?: string; category?: string; q?: string; sort: 'relevance' | 'price-asc' | 'price-desc' }`.
- `getDealBySlug(sql, slug): Promise<DealDetail | null>` returns any non-draft deal with an `availability: 'available' | 'sold_out' | 'paused' | 'ended'`.
- `relatedDeals(sql, deal: DealDetail, limit = 3)`, `hasLiveSampleDeals(sql): Promise<boolean>`.
- `parseDealFilter(params: Record<string, string | string[] | undefined>, known: { parks: string[]; towns: string[]; categories: string[] }): DealFilter` drops unknown values.
- `DealSummary` carries `fromPriceCents`, `fromRegularCents` (the option with the lowest deal price among available options), `isSample`, `soldOut`, primary image, merchant name, town name.

- [ ] Failing tests: `formatCents(6500)==="$65"`, `formatCents(6450)==="$64.50"`; `savings(8500,6500)` → `{cents:2000, percent:23}`; `savings(20000,14000).percent===30`; filter parser drops `sort=bogus`, unknown category; `listDeals` by `park:'yellowstone'` includes Cody horseback; `category:'dining-drinks'` returns only dining; `price-asc` ordered; `q:'horse'` finds the horseback deal; `getDealBySlug` of the expired deal returns `availability:'ended'`, paused → `'paused'`, all-sold-out → `'sold_out'`; unknown slug → null; draft → null.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: catalog queries and money helpers`.

### Task 5: Design system and site chrome

**Files:** `app/globals.css`, `app/layout.tsx`, `components/site/*`, `components/media/Photo.tsx`, `app/icon.svg`.

- [ ] Port camp tokens/scale/buttons/masthead/footer CSS; self-hosted fonts via fontsource imports.
- [ ] `SiteHeader` (wordmark, nav: Deals `/deals/`, Parks `/parks/`, For businesses `/for-businesses/`, My vouchers `/account/` — the last links to a "coming soon" page this phase), overlay variant prop. `SiteFooter` with sister-site links, NPS line, legal links. `SampleBanner` rendered when `hasLiveSampleDeals`. `Photo` renders `srcset` 640/1200/2400 webp with credit.
- [ ] Favicon: SVG "NPD" monogram in the wordmark serif, ink on white, gold "D".
- [ ] Verify: build; header/footer render on placeholder page.
- [ ] Commit `feat: sister-site design system and site chrome`.

### Task 6: Deal cards and listing pages

**Files:** `components/deals/{DealCard,DealGrid,DealFilters,SavingsTag}.tsx`, `app/deals/page.tsx`, `app/parks/page.tsx`, `app/parks/[park]/page.tsx`, `app/parks/[park]/[category]/page.tsx`, `app/towns/[town]/page.tsx`; `tests/e2e/listing.test.ts`.

Card: photo (4:3), "Sample offer" tag when sample, merchant · town meta, serif title, price row `$65  $85̶  Save 23%`, "Sold out" state. Filters are a plain GET form (works without JS). Empty state copy per page. Park/town pages without deals use the "deals coming" layout and `robots: noindex`.

- [ ] Failing e2e tests (fetch against `next start` on a seeded DB, `tests/e2e/server.ts` helper): `/deals/` 200 lists ≥ 9 cards; `/deals/?sort=bogus&category=nope` 200; `/deals/?category=dining-drinks` lists only dining cards; `/parks/zion/` 200 contains `noindex`; `/parks/not-a-park/` 404; `/towns/cody-wy/` contains the horseback deal; `/parks/yellowstone/tours-experiences/` 200.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: deal listings, park, town and category pages`.

### Task 7: Deal detail

**Files:** `app/deals/[slug]/page.tsx`, `components/deals/{PurchasePanel,DealStatusNotice}.tsx`, `components/site/Breadcrumbs.tsx`; extend `tests/e2e/listing.test.ts` → `tests/e2e/deal.test.ts`.

Sections in brief order: breadcrumbs (park / town / category), merchant, title, location, gallery; purchase panel (option radio list with regular, deal, savings; quantity 1..min(per-order limit, remaining); total; disclosure line "Taxes and fees, if any, are shown before you pay."; Buy button disabled with "Checkout opens in 2027" for real deals and "Sample offer — not for sale" for samples); scheduling notice above Buy when required; What's included / not included; Terms (sale window, valid dates, blackout dates, limits, cancellation); How to redeem; Business profile (address, phone, website, directions link `https://www.google.com/maps/dir/?api=1&destination=<encoded address>`); related deals.

- [ ] Failing tests: horseback page shows all three options with `$65`, `$85`, `Save 23%`; scheduling notice present on the scheduling deal; ended deal shows "This deal has ended" and `noindex` and no enabled Buy; sold-out option has `disabled`; unknown slug 404.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: deal detail page with purchase panel`.

### Task 8: Home page and email signup

**Files:** `app/page.tsx`, `components/EmailSignup.tsx`, `app/actions/signup.ts`; `tests/db/signup.test.ts`.

Home: full-bleed photo hero with overlay header, headline, park/town selector (select + Go, GET to `/parks/…` or `/towns/…`), search box (GET `/deals/?q=`), category row, featured destinations (two parks, five towns), curated deals (6 newest live), "How it works" in three steps, email signup (email + destination + explicit consent checkbox). No location sniffing.

**Interfaces — Produces:** `subscribe(sql, { email: string; destination: string | null; consent: boolean }): Promise<'ok' | 'invalid' | 'no-consent'>` writing to `email_subscriber` (unique email+destination, stores `consented_at`).

- [ ] Failing tests: subscribe without consent → `'no-consent'`, nothing stored; bad email → `'invalid'`; valid → `'ok'`, duplicate is still `'ok'` with one row.
- [ ] Run → FAIL. Implement. Run → PASS; e2e: `/` 200 contains wordmark and ≥ 6 deal cards.
- [ ] Commit `feat: home page and email signup`.

### Task 9: Info pages, SEO and 404

**Files:** `app/(info)/{for-businesses,how-it-works,help,terms,privacy}/page.tsx`, `app/account/page.tsx` (coming soon, noindex), `app/not-found.tsx`, `app/sitemap.ts`, `app/robots.ts`, `lib/seo.ts`; `tests/e2e/seo.test.ts`.

Terms and privacy are marked "Draft — not yet in effect" and `noindex` until reviewed. JSON-LD: `BreadcrumbList` on deal/park/town pages; `Product` with `offers` (`AggregateOffer` lowPrice/highPrice, priceCurrency USD, availability) on real deal pages only, never ratings; none on sample deals. Unique title and description per page; canonical with trailing slash.

- [ ] Failing tests: `robots.txt` disallows the private paths; sitemap includes `/parks/yellowstone/`, `/towns/cody-wy/` and excludes `/parks/zion/` and sample-free-but-ended deals; deal page has canonical `…/deals/<slug>/`; sample deal page has no `Product` JSON-LD.
- [ ] Run → FAIL. Implement. Run → PASS.
- [ ] Commit `feat: info pages, sitemap, robots and structured data`.

### Task 10: Verify

- [ ] `npm run typecheck && npm test && npm run build` all pass.
- [ ] Start the app on a seeded DB; screenshot home, a park, a town, `/deals/`, horseback deal, ended deal at 390px and 1280px; check against camp site styling; fix anything off.
- [ ] Keyboard pass on deal page (option radios, quantity, filters reachable, visible focus).
- [ ] Commit any fixes; push branch.
