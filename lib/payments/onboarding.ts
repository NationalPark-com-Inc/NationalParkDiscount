import type postgres from "postgres";
import { audit } from "@/lib/audit";
import { Forbidden, isOwner, type Actor } from "@/lib/auth/access";
import type { ConnectProvider, TransfersStatus } from "./connect";

export type PayoutStatus = "not_started" | "pending" | "active" | "restricted";

const toPayout = (s: TransfersStatus): PayoutStatus => (s === "active" ? "active" : s === "restricted" ? "restricted" : "pending");

/**
 * Start or continue Stripe onboarding for a business. The Stripe account is created once: the business
 * row stays locked while it's created, so a double click can't make two. Returns Stripe's hosted onboarding URL.
 */
export async function startOnboarding(sql: postgres.Sql, provider: ConnectProvider, actor: Actor, merchantId: string, baseUrl: string): Promise<string> {
  if (!isOwner(actor, merchantId)) throw new Forbidden();
  const accountId = await sql.begin(async (tx) => {
    const [m] = await tx`select id, name, email, stripe_account_id, payout_status from merchant where id = ${merchantId} for update`;
    if (!m) throw new Forbidden();
    if (m.stripe_account_id) return m.stripe_account_id as string;
    const id = await provider.createRecipient({ email: m.email ?? actor.email, displayName: m.name });
    await tx`update merchant set stripe_account_id = ${id}, payout_status = 'pending' where id = ${merchantId}`;
    await audit(tx, { actor: actor.userId, action: "merchant.stripe_account", entityType: "merchant", entityId: merchantId, after: { stripeAccountId: id } });
    return id;
  });
  const base = baseUrl.replace(/\/$/, "");
  return provider.onboardingLink(accountId, `${base}/business/payouts/return/`, `${base}/business/payouts/refresh/`);
}

/** Ask Stripe whether the business can receive transfers yet, and record any change. */
export async function refreshPayoutStatus(sql: postgres.Sql, provider: ConnectProvider, merchantId: string): Promise<PayoutStatus> {
  const [m] = await sql`select stripe_account_id, payout_status from merchant where id = ${merchantId}`;
  if (!m?.stripe_account_id) return "not_started";
  const next = toPayout(await provider.transfersStatus(m.stripe_account_id));
  await sql.begin(async (tx) => {
    const [cur] = await tx`select payout_status from merchant where id = ${merchantId} for update`;
    if (cur.payout_status === next) return;
    await tx`update merchant set payout_status = ${next} where id = ${merchantId}`;
    await audit(tx, { actor: null, action: "merchant.payout_status", entityType: "merchant", entityId: merchantId, before: { payoutStatus: cur.payout_status }, after: { payoutStatus: next } });
  });
  return next;
}

export async function merchantForAccount(sql: postgres.Sql, accountId: string): Promise<string | null> {
  const [m] = await sql`select id from merchant where stripe_account_id = ${accountId}`;
  return m ? (m.id as string) : null;
}
