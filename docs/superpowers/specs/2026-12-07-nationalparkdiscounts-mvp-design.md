# NationalParkDiscounts.com — MVP design

Date: December 7, 2026 · Status: approved by Eric (Dec 7, 2026); phases 1 and 2 built
Source of truth for requirements: *NationalParkDiscounts MVP Master Project Brief* (v1.0, Dec 7, 2026). This document records how we will build it and the calls made along the way. Where it says **[Eric]**, it records a decision Eric made; **[call]** marks a builder decision Eric can overrule; **[owner decision]** is a business decision still open.

## 1. Intent

A prepaid, Groupon-style deals marketplace for national parks and their gateway towns. Travelers buy a deal on our site, get a voucher, and redeem it at the business. We earn a commission on each sale. The site is the commerce arm of a three-site family: NationalParkBlogs.com (content) → discovery → NationalParkDiscounts.com (purchase), with NationalParkSummerCamp.com alongside.

**Why now:** Eric will start approaching businesses in **February 2027** **[Eric]**. By then a business must be able to see a real, polished storefront, sign up, connect their payout account and have a deal drafted. Real payments go live before the summer season, after testing and owner approval.

**Success:** a business owner looks at the site in February and sees a premium outdoor-travel brand that sells their experience well; a traveler can buy in under a minute on a phone; a business redeems a voucher in two taps without special hardware; the money always reconciles.

## 2. Goals, non-goals, anti-goals

**Goals:** the brief's MVP: storefront, park/town/category pages, deal detail with options, hosted checkout, per-unit vouchers with QR, merchant portal with phone redemption, admin portal, refunds, commission and weekly payouts, SEO. Built correctly, not as a throwaway **[Eric: "do it right"]**.

**Non-goals (MVP):** reservations or booking calendars, hotel inventory, passes or memberships, native apps, carts across multiple deals, gift purchases, promo codes, loyalty, reviews, advertising placements, offline redemption.

**Anti-goals (failure even if it works):**
- Looks like a coupon site, or doesn't look like the sister sites.
- Any fabricated price, saving, review, sales count or urgency.
- A voucher redeemable twice, at the wrong business, or before payment is confirmed.
- Money that doesn't reconcile to Stripe to the cent.
- Sample deals that could be mistaken for real inventory.

## 3. Decisions already made

- **Name and domain:** NationalParkDiscounts.com (plural) **[Eric]**. The old singular name, README and badge logo are retired.
- **Old site:** the existing `NationalParkDiscount` repo's pass-model app is overwritten **[Eric]**. Work happens on branch `claude/marketplace-mvp`.
- **Transaction model:** Model A, prepaid on our platform (brief).
- **Stack:** keep the repo's Next.js + Supabase + Stripe; Stripe Connect for merchants **[call, Eric did not object]**. The camp site is static Astro; this site needs a server for checkout, webhooks and portals, so the camp design is ported, not shared as code.

## 4. Brand and design

Reference: `NationalPark_summerCamp` repo, which was matched to NationalParkBlogs.com. I could not access the blogs site or repo directly; the camp site stands in for both.

- **Wordmark:** `NationalPark<em>Discounts</em>.com`: Newsreader serif, "Discounts" in gold italic, exactly as the camp masthead. No badge logo **[call]**. Favicon follows the camp site's favicon approach.
- **Tokens copied verbatim** from camp `global.css`: white page, `--stone #f4f2ee` panels, `--ink #1b1f24`, `--graphite #5b6470`, `--hairline #e3e1dc`, `--glacier #2b5f8e` (links, primary actions), `--gold #b9862a` (small highlights only); Newsreader for headlines and reading text, Schibsted Grotesk for facts, prices, filters, buttons; the 1.25 type scale; pill buttons (`.btn-primary` ink → glacier on hover).
- **Masthead and footer:** same structure as the camp `Base.astro`, including the overlay variant over a full-bleed photo. Nav: *Deals · Parks · For businesses · My vouchers*. Footer adds sister-site links (Trip guides → NationalParkBlogs.com, Summer camps → NationalParkSummerCamp.com) and the NPS non-affiliation line.
- **Photography:** photo-first like the camp site; every photo carries a credit. Sample deals use public-domain NPS photos from the camp repo, never business photos we don't have rights to. Real deals require merchant-supplied photos with a rights confirmation at upload.
- **New components in the camp idiom:** deal card (photo, serif title, `Merchant · Town` meta line, sans price block: deal price, struck-through regular price, "Save 23%", percent rounded down so it never overstates), purchase panel, option selector, voucher view, status badges.
- **Sample-data labeling:** while any sample deal exists, a banner on every page and a "Sample offer" tag on each sample card and deal page. Sample deals cannot be purchased in production.

## 5. Information architecture and URLs

Stable, descriptive, trailing slash like the camp site **[call]**:

| URL | Page |
|---|---|
| `/` | Home: park/town selector, search, categories, featured destinations, curated deals, email signup |
| `/parks/` and `/parks/yellowstone/` | Park landing: intro, deals in and around the park, filters, links to towns and guides |
| `/towns/cody-wy/` | Gateway town landing (slug includes state so 64 parks never collide) |
| `/parks/yellowstone/tours-experiences/` | Park × category listing (indexable when it has deals) |
| `/deals/` | All deals: filter by destination and category, sort by relevance or price |
| `/deals/guided-horseback-riding-cody/` | Deal detail |
| `/checkout/…`, `/orders/…`, `/v/<token>`, `/account/…`, `/business/…`, `/admin/…` | Private; `noindex` and blocked in robots.txt |
| `/for-businesses/`, `/help/`, `/terms/`, `/privacy/`, `/how-it-works/` | Public static pages |

Park IDs and slugs come from the camp repo's `parks.json` (64 parks, including Chiricahua) so links between the sites line up. Towns are their own records and can serve several parks (Jackson → Grand Teton and Yellowstone). Pages with no active deals are `noindex` and left out of the sitemap, as the camp site does for parks without camps.

## 6. Data model (Supabase Postgres)

Designed once for the whole MVP so later phases add behavior, not tables. Money is always integer cents. IDs are UUIDs; slugs are for URLs only.

- **park**, **town**, **park_town** (many-to-many), **category**.
- **merchant** (business profile, status: applied → approved → suspended; Stripe connected account ID; commission override), **merchant_location** (address, lat/lng, town), **merchant_member** (user ↔ merchant, role: owner | staff).
- **deal** (merchant, title, slug, description sections, restrictions, how-to-redeem, scheduling-required flag, sale window, valid-use window, blackout dates, per-order and per-customer limits, status: draft | pending_approval | active | paused | expired; sold-out is derived from inventory), **deal_location**, **deal_park**, **deal_town**, **deal_image** (with credit and rights confirmation).
- **deal_revision**: an edit to a live deal is saved as a pending revision, approved by an admin, then applied. Purchased terms never change (see order_line snapshot).
- **deal_option** (label, regular price, deal price, inventory cap, sold count, active).
- **customer** (Supabase auth user + email), **order** (customer, status: pending | paid | partially_refunded | refunded | disputed), **order_line** (deal option, quantity, unit price, **commission snapshot**: rate and cents, **terms snapshot**: JSON of the deal's title, inclusions, restrictions, valid dates and redemption instructions at purchase time).
- **inventory_hold** (option, quantity, expires_at, checkout session ID).
- **payment** (Stripe Checkout session, payment intent, charge, amounts, fees).
- **voucher** (one per unit; order_line, unit number, human code, opaque token, status: issued | redeemed | refunded | void, plus `promo_value_expires_on`), **redemption** (voucher, merchant, staff user, time; unique per voucher).
- **refund**, **dispute**, **transfer** (Stripe transfer per order line, status), **payout_batch**.
- **notification** (idempotency key, type, recipient, sent_at), **audit_event** (actor, action, entity, before/after JSON), **stripe_event** (event ID, processed_at, for webhook idempotency).

Access: row-level security on every table. Merchants see only their own rows; customers only their own orders and vouchers; admin via a role claim. Privileged writes (money, vouchers, redemption) happen only in server code or Postgres functions, never from the browser.

## 7. Key flows

**Purchase.** One deal, one option, quantity N per checkout (no cart) **[call]**. The server re-reads price, inventory, sale window, limits and merchant status, then creates an inventory hold and a Stripe Checkout session in one step. The hold lasts as long as the Checkout session (30 minutes, Stripe's minimum session expiry, to verify) and is released by the `checkout.session.expired` webhook or a sweep job. Taxes and fees are shown before payment.

**Payment confirmation.** Only the verified `checkout.session.completed` webhook marks an order paid. Each Stripe event is recorded and processed once. On payment: hold converts to sold, vouchers are issued, emails are queued, all in one transaction.

**Customer access.** Guest checkout with email; the confirmation email has the vouchers, and *My vouchers* uses an email sign-in link (Supabase magic link), no passwords **[call]**.

**Voucher.** Human code `NPD-7K3Q-M9XD` (Crockford base32, no confusable characters) and a 128-bit random token. The QR code encodes `https://nationalparkdiscounts.com/v/<token>`, never customer data. Printable and phone-friendly.

**Redemption, no app needed.** Staff point the phone camera at the QR code, which opens `/v/<token>`. Signed in as staff of the right business, they see the voucher and an explicit **Redeem** button; anyone else sees only the voucher's own view or a sign-in prompt. Code entry in the business portal does the same. Redeem is a single Postgres function that locks the voucher row, checks paid status, correct merchant, valid dates, and not redeemed/refunded/void, then writes the redemption. Two simultaneous scans: one succeeds, one sees "already redeemed at 2:14 pm by Dana".

**Scheduling.** When a deal requires it, the deal page says so before purchase and the voucher shows the business's contact details. Booking doesn't redeem.

**Merchant onboarding.** Business signs up → profile and location → Stripe Connect hosted onboarding (Accounts v2 recipient accounts with the Express dashboard, per Stripe's current marketplace guidance) for identity and bank details, so we never store them → admin approves → can sell. Staff are invited by the owner by email.

**Deals.** Merchants or staff create drafts; admins approve every new deal and every material edit. Admin can pause a deal without affecting vouchers already sold.

**Money.** Stripe Connect *separate charges and transfers*: the customer pays our platform account; when a voucher is redeemed it becomes eligible; a weekly job transfers each eligible order line's net amount to the merchant, using the original charge as the transfer's source. Commission is the purchase-time snapshot. Refunds come out of the platform balance; a transfer already made is reversed if a refunded or disputed voucher had been paid out.

**Refunds and disputes.** Admin can refund a whole order or individual vouchers (partial refund). A refund voids the affected vouchers. A Stripe dispute marks the order disputed, blocks unredeemed vouchers and holds transfers until resolved. Corrections are logged, never deleted.

**Notifications** (Resend, all idempotent): customer purchase confirmation with vouchers; merchant new-sale email (deal, option, quantity, sale amount, merchant earnings, link to order); redemption receipt; refund notice; merchant approval. Marketing opt-in is separate and consented.

## 8. Phases against the February date

| When | Phase | What Eric can show a business at the end |
|---|---|---|
| Dec | 1. Foundation and storefront: remove pass code, port design, full schema, park/town/category/deal pages from the database with labeled sample deals, SEO basics | The real site with sample deals |
| early Jan | 2. Business signup, Stripe Connect onboarding, admin approvals, merchant deal drafts, audit log | "Sign up here and we'll build your deal together" |
| late Jan–Feb | 3. Checkout in Stripe test mode, webhooks, inventory, vouchers, emails, My vouchers, phone redemption | A full test purchase and a redemption on their own phone |
| Feb–Mar | 4. Refunds, disputes, weekly transfers, earnings page, reconciliation report; independent security review | Business earnings dashboard |
| Apr | 5. Pilot with approved businesses and real offers; live payments only after Eric's approval | Live for the summer season |

Each phase ends with a working site deployed to a preview link and gets its own implementation plan.

## 9. Engineering safeguards

Secrets server-side only; webhook signatures verified; every money, voucher and email action idempotent; inventory and redemption changes transactional; separate staging and production (two Supabase projects, Stripe test and live, Vercel preview and production); database migrations in the repo; daily backups (Supabase); error monitoring **[call: Sentry, free tier]**; audit log for approvals, money and redemption corrections.

**Testing:** unit tests for money math (cents, commission, refunds, transfers); database tests for the redeem and hold functions, including concurrent attempts; end-to-end tests (Playwright) for purchase → webhook → voucher → redeem → refund in Stripe test mode; mobile layout checks at phone widths; accessibility checks (keyboard, contrast, labels).

## 10. Builder calls (Eric can overrule)

- Network wordmark, no badge logo.
- No cart; one deal option per checkout.
- Guest checkout plus magic-link *My vouchers*; no passwords.
- Directions link and address instead of an embedded Google Map (no API key or map costs at MVP).
- Town slugs include the state (`cody-wy`).
- One Stripe transfer per order line, weekly.
- Hosting on Vercel; DNS stays with the current registrar.
- Analytics: a first-party events table for deal views, checkout starts and purchases; no third-party trackers at MVP.

## 11. Business decisions

Decided by Eric on December 7, 2026 **[Eric]**:
1. MVP launches with clearly labeled sample deals until real businesses sign.
2. Commission: **15%** of the deal price (default; per-merchant/per-deal overrides stay possible).
3. **The business pays card-processing fees**, deducted from its earnings (currently 2.9% + 30¢ per order, split across the vouchers in it). Stripe does not let platforms pass chargeback (dispute) fees to connected accounts, so we pay those.
4. **Weekly payouts** for redeemed vouchers.
5. Merchant agreement: drafted from research of comparable deal sites, for attorney review.

Still open, needed before live payments (see the merchant agreement draft's attorney notes):
6. Merchant of record: proposed that the platform is, which this payment design assumes; confirm with Stripe and a lawyer, including how long funds may be held before redemption.
7. Customer refund policy and the unused-voucher rule (promotional value vs paid value; state gift-certificate laws vary).
8. Sales tax treatment of vouchers.
9. Customer support contact and hours (the site shows a placeholder hello@nationalparkdiscounts.com); terms of use; privacy policy.

## 12. What Eric needs to set up (I can't create these)

Supabase account (staging and production projects), Stripe account with Connect enabled (test mode is enough until April), Vercel account, Resend account with the domain verified, and DNS access for nationalparkdiscounts.com. Until then the site runs locally against a local Supabase and Stripe test mode.

## 13. Left to the builder

Component structure, file layout, exact copy, Postgres function details, job scheduling mechanism (Vercel cron or Supabase scheduled functions), email templates, and the precise structured-data types per page.
