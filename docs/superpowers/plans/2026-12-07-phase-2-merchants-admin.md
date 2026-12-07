# Phase 2: Business Signup, Portal and Admin Approvals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A business can apply, sign in by emailed link, connect payouts through Stripe, and draft deals; an admin approves businesses and deals; every approval is in an audit log.

**Architecture:** Server actions call service functions in `lib/` that take `(sql, actor, …)`, check authorization themselves, write in one transaction, and record `audit_event` and `notification` rows. Supabase Auth issues sessions (magic link) through `@supabase/ssr`; pages resolve the signed-in user once and pass it as `actor`. Stripe Connect uses Accounts v2 (recipient configuration, express dashboard, platform owns fees and losses) behind a `ConnectProvider` interface so tests use a fake. Email goes out from the `notification` table through Resend when `RESEND_API_KEY` is set.

**Tech Stack:** Next.js 16 (proxy.ts), `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120, `stripe` 23.2 (v2 core accounts), Postgres 16, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-nationalparkdiscounts-mvp-design.md` (§7 Merchant onboarding, Deals, Notifications; §9 safeguards)

## Global Constraints

- Every privileged change goes through a service function that (1) checks the actor's role in the database, (2) runs in one transaction, (3) writes `audit_event` with before/after. UI visibility is never authorization.
- Admins: users whose email is in `ADMIN_EMAILS` (comma-separated env) are added to `app_admin` at sign-in. No admin email is hard-coded.
- Stripe Connect: Accounts v2 only. Create with `dashboard: "express"`, `defaults.responsibilities.fees_collector: "application"`, `losses_collector: "application"`, `configuration.recipient.capabilities.stripe_balance.stripe_transfers.requested: true`. Ready = `configuration.recipient.capabilities.stripe_balance.stripe_transfers.status === "active"`. Onboard with v2 Account Links, `use_case.type: "account_onboarding"`, `configurations: ["recipient"]`.
- A deal can be approved only if its business is `approved` and payouts are `active` (sample deals exempt). A business can draft deals before approval.
- Live deal edits never change sold terms: a change to a deal that has sales creates a `deal_revision`; option prices with sales are immutable (add a new option instead).
- Money in integer cents; prices entered as dollars are parsed exactly (`"89"`, `"89.00"`, `"89.5"` → 8900, 8900, 8950; anything else rejected).
- Commission default 15% (1500 bps) shown on Deal Sheet; card fee text from `lib/site.ts`.
- All new private pages `noindex`; `/business/`, `/admin/`, `/sign-in/` stay disallowed in robots (`/sign-in/` added).

## Review Focus

1. A signed-in staff member of business A tries to read or edit business B's deal (by URL id) → refused, nothing changes, nothing leaks.
2. The same application submitted twice (double click) → one business, one invite, one set of emails.
3. Approving a deal whose business has no active payouts, or approving twice → refused / no second audit event.
4. Editing a live deal that already has sales → stored as a pending revision; the live page and sold terms are unchanged until approved.
5. Malformed money and dates in the deal form (`"$1,2"`, negative, deal ≥ regular, valid end before start) → field errors, nothing saved.

---

### Task 1: Schema additions and test helpers

**Files:** `supabase/migrations/20261208000100_merchant_portal.sql`; `tests/db/harness.ts` (add `createUser(sql, email): Promise<string>`); `tests/db/portal-schema.test.ts`.

Adds: `merchant.payout_status text not null default 'not_started'` (`not_started | pending | active | restricted`), `merchant.application jsonb` (what they told us), `merchant.rejected_reason text`; `merchant_invite (id, merchant_id, email, role member_role, created_at, accepted_at, accepted_by uuid)` unique `(merchant_id, lower(email))`; `deal.rejected_reason text`, `deal.reviewed_by uuid`; `merchant_application_key (idempotency_key text pk, merchant_id uuid)`. RLS enabled, no anon grants.

- [ ] Failing test: tables/columns exist; duplicate invite for same merchant+email (case-insensitive) rejected; anon cannot select `merchant_invite`.
- [ ] Implement; PASS; commit `feat(db): merchant portal schema`.

### Task 2: Audit, notifications and email sending

**Files:** `lib/audit.ts`, `lib/notify.ts`, `lib/email/{templates.ts,send.ts}`; tests `tests/db/notify.test.ts`.

**Produces:**
- `audit(tx, e: { actor: string | null; action: string; entityType: string; entityId: string; before?: unknown; after?: unknown }): Promise<void>`
- `enqueue(tx, n: { key: string; kind: NotificationKind; to: string; data: Record<string, unknown> }): Promise<boolean>` (false when key exists)
- `type NotificationKind = 'merchant_application_received' | 'admin_new_application' | 'merchant_approved' | 'merchant_rejected' | 'deal_submitted_admin' | 'deal_approved' | 'deal_rejected'`
- `renderEmail(kind, data): { subject: string; text: string }`
- `sendPending(sql, transport: (m: {to; subject; text}) => Promise<void>, limit = 20): Promise<number>`; `resendTransport(apiKey, from)`.

- [ ] Failing tests: enqueue twice with same key → one row, second returns false; sendPending sends unsent rows once and stamps `sent_at`; a transport error leaves the row unsent; every kind renders a non-empty subject and text.
- [ ] Implement; PASS; commit.

### Task 3: Sign-in and access

**Files:** `lib/auth/supabase.ts` (server + proxy clients), `lib/auth/access.ts`, `lib/auth/current.ts`, `proxy.ts`, `app/(plain)/sign-in/page.tsx` + action, `app/auth/callback/route.ts`, `app/auth/sign-out/route.ts`; tests `tests/db/access.test.ts`, `tests/e2e/auth.test.ts`.

**Produces:**
- `type Actor = { userId: string; email: string; isAdmin: boolean; memberships: { merchantId: string; role: 'owner' | 'staff' }[] }`
- `onSignIn(sql, user: { id: string; email: string }, adminEmails: string[]): Promise<Actor>` — upserts `app_admin` if listed (removes if not), accepts open invites for that email (inserting `merchant_member`, stamping invite), returns access.
- `loadActor(sql, userId, email): Promise<Actor>`
- `getActor(): Promise<Actor | null>` (pages), `requireActor(next: string)` redirects to `/sign-in/?next=`.
- `canManageMerchant(actor, merchantId): boolean` (admin or member), `isOwner(actor, merchantId)`.

- [ ] Failing tests: onSignIn accepts a matching invite (case-insensitive) exactly once; admin email list grants and revokes admin; a non-matching user gets no membership; e2e: `/business/` and `/admin/` redirect (307/303) to `/sign-in/?next=…` when signed out; `/sign-in/` renders an email form and is noindex.
- [ ] Implement; PASS; commit.

### Task 4: Business application

**Files:** `lib/merchants/apply.ts`, `lib/merchants/validate.ts`, `app/(plain)/for-businesses/apply/page.tsx` + `ApplyForm.tsx` + action; link from `/for-businesses/`; tests `tests/db/apply.test.ts`, `tests/unit/validate-merchant.test.ts`, e2e render.

**Produces:** `applyAsMerchant(sql, input: ApplicationInput, key: string): Promise<{ ok: true; merchantId: string } | { ok: false; errors: Record<string, string> }>` with fields business name, contact name, email, phone, website?, town (launch town slug), categories (≥1 slug), description (20–1000 chars), address line1/city/state/postal, guided-in-park checkbox + CUA number (required when checked), agreement checkbox. Creates merchant (`applied`, slug from name, unique with suffix), location, owner invite, notifications (`merchant_application_received` to applicant, `admin_new_application` to each ADMIN_EMAILS), audit. Idempotent by key (form carries a random key).

- [ ] Failing tests: valid input creates exactly one merchant, location, invite, two+ notifications, one audit event; same key twice → same merchantId, nothing duplicated; missing agreement / bad email / unknown town / CUA box without number → errors keyed by field, nothing written; slug collision gets `-2`.
- [ ] Implement; PASS; commit.

### Task 5: Admin — businesses

**Files:** `lib/admin/merchants.ts`, `app/(plain)/admin/layout.tsx` (requires admin), `app/(plain)/admin/page.tsx` (queues: applications, deals awaiting review, recent audit), `app/(plain)/admin/merchants/[id]/page.tsx` + actions; tests `tests/db/admin-merchants.test.ts`.

**Produces:** `listMerchantsByStatus(sql, status)`, `getMerchantForAdmin(sql, id)`, `approveMerchant(sql, actor, id)`, `rejectMerchant(sql, actor, id, reason)`, `suspendMerchant(sql, actor, id, reason)` (also pauses its active deals). Each throws `Forbidden` for non-admins, `Conflict` for wrong state; writes audit + notification.

- [ ] Failing tests: non-admin approve → Forbidden, no change; approve applied → approved, `approved_at`, audit before/after, `merchant_approved` email; approve twice → Conflict, one audit row; reject needs a reason; suspend pauses active deals.
- [ ] Implement; PASS; commit.

### Task 6: Business portal and deal drafts

**Files:** `lib/deals/form.ts` (parse/validate), `lib/deals/drafts.ts`, `app/(plain)/business/layout.tsx` (requires sign-in, picks merchant), `app/(plain)/business/page.tsx` (status, payouts card, deals), `app/(plain)/business/deals/new/page.tsx`, `app/(plain)/business/deals/[id]/page.tsx`, `components/business/DealForm.tsx`; tests `tests/unit/deal-form.test.ts`, `tests/db/drafts.test.ts`.

**Produces:**
- `parseDollars(s: string): number | null`
- `parseDealForm(fd: Record<string,string|string[]>): { ok: true; value: DealInput } | { ok: false; errors: Record<string,string> }` — title, summary, category, towns, parks (derived from towns), description, included/not-included (one per line), duration?, good-for?, restrictions (one per line), cancellation, redemption, scheduling flag + instructions, sale start/end dates, valid from/until, blackout?, max per order, options[] (label, regular, deal, cap?).
- `createDraft(sql, actor, merchantId, input): Promise<string>`; `updateDeal(sql, actor, dealId, input): Promise<'updated' | 'revision'>` (draft/rejected → update in place; active/paused with sales → `deal_revision`; active without sales → back to draft? no: revision too); `submitDeal(sql, actor, dealId)`; `pauseDeal(sql, actor, dealId)` / `resumeDeal` (owner or admin; resume only if approved before).
- Photo: choose from the sample library for now with a rights confirmation checkbox **[upload in phase 3]**.

- [ ] Failing tests: parseDollars cases (incl. `"$1,2"` null, `"-5"` null, `"1,250"` 125000); form rejects deal ≥ regular, valid end before start, sale end before start, no options; staff of A editing B's deal → Forbidden; draft update in place; editing a deal with sales → revision row, live deal untouched; submit sets pending_approval + admin notification; pause/resume rules.
- [ ] Implement; PASS; commit.

### Task 7: Admin — deal review

**Files:** `lib/admin/deals.ts`, `app/(plain)/admin/deals/[id]/page.tsx` (renders the public deal layout as preview + Deal Sheet + approve/reject), actions; tests `tests/db/admin-deals.test.ts`.

**Produces:** `approveDeal(sql, actor, id)`, `rejectDeal(sql, actor, id, reason)`, `approveRevision(sql, actor, revisionId)` (applies proposed fields; options: price changes allowed only on options with `sold_count = 0`, new options appended), `rejectRevision`.

- [ ] Failing tests: approve requires merchant approved + payouts active (sample exempt) else Conflict; approve pending → active, `approved_at`, audit, `deal_approved` email; approve twice → Conflict; reject requires reason → status `draft` with reason; revision approval applies text and new option, refuses price change on sold option.
- [ ] Implement; PASS; commit.

### Task 8: Stripe Connect payouts setup

**Files:** `lib/payments/connect.ts` (`ConnectProvider`, `stripeConnect(secret)`), `lib/payments/onboarding.ts`, `app/business/payouts/start/route.ts`, `app/business/payouts/return/route.ts`, `app/api/stripe/connect-events/route.ts`; tests `tests/db/onboarding.test.ts` with `tests/fakes/connect.ts`.

**Produces:**
- `interface ConnectProvider { createRecipient(m: { email: string; displayName: string }): Promise<string>; onboardingLink(accountId: string, returnUrl: string, refreshUrl: string): Promise<string>; transfersStatus(accountId: string): Promise<'active' | 'pending' | 'restricted' | 'unrequested'> }`
- `startOnboarding(sql, provider, actor, merchantId, baseUrl): Promise<string>` (owner or admin; creates account once — concurrency-safe via row lock — stores id, sets `pending`, returns link URL)
- `refreshPayoutStatus(sql, provider, merchantId): Promise<PayoutStatus>` (audit on change)
- Events route: verify with `stripe.parseEventNotification(raw, sig, STRIPE_CONNECT_WEBHOOK_SECRET)`; for account events, look up merchant by `related_object.id` and refresh; record `stripe_event` id once.

- [ ] Failing tests: start twice (even concurrently) creates one account; staff (non-owner) → Forbidden; refresh maps provider statuses and audits a change once; unknown account id ignored.
- [ ] Implement; PASS; commit.

### Task 9: Verify

- [ ] typecheck, full suite, build; screenshots of apply form, business dashboard, deal form, admin queue at 390/1280 (signed-in pages rendered via a test-only seeded session is NOT allowed — screenshot with the services seeded and pages rendered through a dev-only route is also not allowed; instead render the components in a Vitest DOM snapshot or skip screenshots for signed-in pages and note it).
- [ ] Update README (env vars, admin setup, Stripe setup steps), design doc phase table; commit; push branch.
