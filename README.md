# NationalParkDiscount.com

Discounts from local businesses in the towns at Yellowstone's gates. Travelers browse every deal for free and buy a 3-day ($15) or 7-day ($25) pass to redeem. Businesses list for free and can pay for featured spots.

Launch towns: West Yellowstone, Gardiner and Jackson Hole. Red Lodge, Cody, Cooke City and Island Park show as "coming soon" and already accept business sign-ups.

## Run it locally

```bash
npm install
cp .env.example .env.local   # optional; leave values blank for demo mode
npm run dev                  # http://localhost:3000
```

With no keys set, the site runs in **demo mode**: deals come from sample data in `lib/data.ts` (every sample business is labeled "Sample"), passes are free demo passes saved in the browser, and business sign-ups are not stored.

## How it fits together

| Area | Where | Notes |
| --- | --- | --- |
| Pages | `app/` | Home, `/deals` (search), `/towns/[slug]`, `/deals/[id]`, `/saved`, `/pass`, `/business`, `/business/dashboard` (demo) |
| Sample data | `lib/data.ts` | Towns, categories, deals, pass prices |
| Pass and coupons on the phone | `lib/pass-client.ts` | Saved in local storage so coupons open without signal |
| Payments | `app/api/checkout/route.ts`, `lib/stripe.ts` | Stripe Checkout when `STRIPE_SECRET_KEY` and price IDs are set |
| Business sign-up | `app/api/business/route.ts` | Saves to Supabase and sends a confirmation email when keys are set |
| Database | `supabase/migrations/0001_init.sql` | Towns, businesses, deals, submissions, passes, redemptions |

## Going live checklist

1. Create a Supabase project, run the migration, and set the three Supabase variables.
2. Create two one-time Stripe prices ($15 and $25) and set `STRIPE_SECRET_KEY`, `STRIPE_PRICE_3_DAY`, `STRIPE_PRICE_7_DAY`. Turn on Stripe Tax.
3. Deploy (Vercel works with no extra config) and point nationalparkdiscount.com at it from GoDaddy's DNS settings.
4. Replace the sample deals with real ones and set `NEXT_PUBLIC_SHOW_SAMPLE_BANNER=false`.

## Not built yet

- Reading live deals from Supabase instead of `lib/data.ts`
- An admin page to review submissions and publish deals
- Saving redemptions, saves and views to the database (the staff "Mark as used" button and the business dashboard work on this phone and sample numbers for now)
- Business sign-in for the dashboard
- Restoring a pass on a second phone by email
- Featured-spot payments for businesses

The site is not affiliated with the National Park Service; keep that line in the footer and avoid NPS branding.
