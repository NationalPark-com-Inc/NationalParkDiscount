# NationalParkDiscounts.com

A prepaid deals marketplace for America's national parks and their gateway towns. Travelers buy a deal on the site, get a voucher, and redeem it at the business. The site earns a commission on each sale. It is the commerce member of a three-site family with NationalParkBlogs.com and NationalParkSummerCamp.com, and uses the same design.

Launch area: Yellowstone and Grand Teton, with West Yellowstone, Gardiner, Cody, Jackson and Red Lodge.

- Design: `docs/superpowers/specs/2026-12-07-nationalparkdiscounts-mvp-design.md`
- Current plan: `docs/superpowers/plans/2026-12-07-phase-1-storefront.md`

## Status

| Phase | What | State |
|---|---|---|
| 1 | Storefront: parks, towns, categories, deal pages, sample deals | done |
| 2 | Business signup, Stripe Connect onboarding, admin approvals | built; needs Supabase + Stripe keys to run end to end |
| 3 | Checkout (test mode), vouchers, emails, phone redemption | |
| 4 | Refunds, disputes, weekly payouts, reconciliation | |
| 5 | Pilot with real businesses; live payments after owner approval | |

## Run it locally

Needs Node 22 and Postgres 16.

```bash
npm install
cp .env.example .env.local          # set DATABASE_URL
psql "$DATABASE_URL" -f tests/db/auth-stub.sql   # only for a plain Postgres; Supabase already has auth
psql "$DATABASE_URL" -f supabase/migrations/20261207000100_marketplace.sql
psql "$DATABASE_URL" -f supabase/seed.sql
npm run dev                          # http://localhost:3000
```

On Supabase, run the migration and seed in the SQL editor (or `supabase db push`), and set `DATABASE_URL` to the pooled connection string.

## Turning on sign-in, payouts and email

| What | Where | Env vars |
|---|---|---|
| Sign-in by emailed link | Supabase project → Authentication → URL configuration: add `https://<site>/auth/callback/` as a redirect URL | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| Admin access | Put admin emails here; they become admins when they sign in | `ADMIN_EMAILS=you@example.com,ops@example.com` |
| Business payouts | Stripe → Connect enabled (test mode first). Event destination for connected-account (v2) events → `https://<site>/api/stripe/connect-events` | `STRIPE_SECRET_KEY`, `STRIPE_CONNECT_WEBHOOK_SECRET` |
| Email | Resend account with the domain verified. Without a key, emails wait in the `notification` table | `RESEND_API_KEY`, `EMAIL_FROM` |

Run both migrations in order (`supabase/migrations/`), then `supabase/seed.sql` for the sample catalog.

### How a business gets on sale
1. They apply at `/for-businesses/apply/` (creates the business as *applied* and an owner invitation for their email).
2. They sign in at `/sign-in/` with that email; the invitation links them to the business.
3. In `/business/` they set up payouts with Stripe and draft deals, then submit them.
4. An admin approves the business at `/admin/`, then approves each deal. A deal can't go on sale until the business is approved and Stripe says payouts are ready.
5. Edits to a deal that has been on sale become a change request the admin approves; sold terms never change.

## Tests

```bash
npm test
```

Database and page tests start a throwaway Postgres with `initdb` (the Postgres 16 binaries must be on the machine), load the migration and seed, and remove it afterwards.

## Where things live

| Path | What it is |
|---|---|
| `app/` | Pages (Next.js App Router) |
| `components/` | Site chrome, deal cards, purchase panel |
| `lib/catalog/` | Read queries for parks, towns, categories and deals |
| `lib/money.ts` | Money is integer cents; formatting and savings |
| `supabase/migrations/` | The full marketplace schema with row-level security |
| `data/` | Parks (shared with the camp site), photo credits, sample catalog |
| `scripts/build-seed.ts` | Writes `supabase/seed.sql` from `data/` |

## Sample deals

Every sample business and deal is invented and flagged `is_sample`. They show a "Sample offer" tag, can't be bought, and a banner shows across the site while any are live. Never present them as real offers.

## Rules worth keeping

- No invented prices, savings, reviews, ratings, sales counts or urgency.
- Savings percentages round down.
- Not affiliated with the National Park Service; keep that line in the footer.
