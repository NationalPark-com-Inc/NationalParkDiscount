import type postgres from "postgres";
import { audit } from "@/lib/audit";
import { assertAdmin, Conflict, type Actor } from "@/lib/auth/access";
import { enqueue } from "@/lib/notify";

type Status = "applied" | "approved" | "suspended";

export type MerchantRow = {
  id: string; slug: string; name: string; status: Status; email: string | null; phone: string | null;
  payoutStatus: string; isSample: boolean; createdAt: Date; application: Record<string, unknown> | null; rejectedReason: string | null;
};

const toRow = (r: Record<string, any>): MerchantRow => ({
  id: r.id, slug: r.slug, name: r.name, status: r.status, email: r.email, phone: r.phone, payoutStatus: r.payout_status,
  isSample: r.is_sample, createdAt: r.created_at, application: r.application, rejectedReason: r.rejected_reason,
});

export async function listMerchantsByStatus(sql: postgres.Sql, status: Status): Promise<MerchantRow[]> {
  return (await sql`select * from merchant where status = ${status} order by created_at desc`).map(toRow);
}

export async function getMerchantForAdmin(sql: postgres.Sql, id: string): Promise<MerchantRow | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [r] = await sql`select * from merchant where id = ${id}`;
  return r ? toRow(r) : null;
}

/** Lock the business row, check its state, apply the change, audit it and queue the email, all at once. */
async function transition(
  sql: postgres.Sql, actor: Actor, id: string, action: string,
  allowedFrom: Status[], to: Status, extra: { reason?: string } = {},
  after?: (tx: postgres.TransactionSql, m: Record<string, any>) => Promise<void>,
) {
  assertAdmin(actor);
  await sql.begin(async (tx) => {
    const [m] = await tx`select * from merchant where id = ${id} for update`;
    if (!m) throw new Conflict("That business doesn't exist.");
    if (!allowedFrom.includes(m.status)) {
      throw new Conflict(m.status === to ? `This business is already ${to}.` : `Can't ${action} a business that is ${m.status}.`);
    }
    await tx`
      update merchant set status = ${to},
        approved_at = case when ${to} = 'approved' then now() else approved_at end,
        rejected_reason = ${extra.reason ?? null}
      where id = ${id}`;
    await audit(tx, {
      actor: actor.userId, action: `merchant.${action}`, entityType: "merchant", entityId: id,
      before: { status: m.status }, after: { status: to, ...(extra.reason ? { reason: extra.reason } : {}) },
    });
    if (after) await after(tx, m);
  });
}

export async function approveMerchant(sql: postgres.Sql, actor: Actor, id: string): Promise<void> {
  await transition(sql, actor, id, "approve", ["applied", "suspended"], "approved", {}, async (tx, m) => {
    if (m.email) await enqueue(tx, { key: `merchant:${id}:approved:${Date.now()}`, kind: "merchant_approved", to: m.email, data: { merchantId: id, businessName: m.name } });
  });
}

export async function rejectMerchant(sql: postgres.Sql, actor: Actor, id: string, reason: string): Promise<void> {
  const r = reason.trim();
  if (!r) throw new Conflict("Give a reason so the business knows why.");
  await transition(sql, actor, id, "reject", ["applied"], "suspended", { reason: r }, async (tx, m) => {
    if (m.email) await enqueue(tx, { key: `merchant:${id}:rejected`, kind: "merchant_rejected", to: m.email, data: { merchantId: id, businessName: m.name, reason: r } });
  });
}

/** Stop a business from selling. Its live deals are paused; vouchers already sold stay valid. */
export async function suspendMerchant(sql: postgres.Sql, actor: Actor, id: string, reason: string): Promise<void> {
  const r = reason.trim();
  if (!r) throw new Conflict("Give a reason for the record.");
  await transition(sql, actor, id, "suspend", ["approved"], "suspended", { reason: r }, async (tx) => {
    const paused = await tx`update deal set status = 'paused' where merchant_id = ${id} and status = 'active' returning id`;
    for (const d of paused) {
      await audit(tx, { actor: actor.userId, action: "deal.pause", entityType: "deal", entityId: d.id, before: { status: "active" }, after: { status: "paused", reason: "business suspended" } });
    }
  });
}
