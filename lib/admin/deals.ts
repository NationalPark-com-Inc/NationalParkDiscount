import type postgres from "postgres";
import { audit } from "@/lib/audit";
import { assertAdmin, Conflict, type Actor } from "@/lib/auth/access";
import { dealColumns, writeLinks } from "@/lib/deals/drafts";
import type { DealInput } from "@/lib/deals/form";
import { enqueue } from "@/lib/notify";

export type ReviewItem = { kind: "deal" | "revision"; id: string; dealId: string; title: string; merchantName: string; submittedAt: Date };

/** New deals awaiting approval and proposed changes to live deals, oldest first. */
export async function listDealsForReview(sql: postgres.Sql): Promise<ReviewItem[]> {
  const rows = await sql`
    select 'deal' as kind, d.id, d.id as deal_id, d.title, m.name as merchant_name, coalesce(d.submitted_at, d.updated_at) as submitted_at
    from deal d join merchant m on m.id = d.merchant_id where d.status = 'pending_approval'
    union all
    select 'revision', r.id, d.id, d.title, m.name, r.submitted_at
    from deal_revision r join deal d on d.id = r.deal_id join merchant m on m.id = d.merchant_id where r.status = 'pending'
    order by submitted_at`;
  return rows.map((r) => ({ kind: r.kind, id: r.id, dealId: r.deal_id, title: r.title, merchantName: r.merchant_name, submittedAt: r.submitted_at }));
}


async function lockForReview(tx: postgres.TransactionSql, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Conflict("That deal doesn't exist.");
  const [d] = await tx`
    select d.*, m.status as merchant_status, m.payout_status, m.email as merchant_email, m.name as merchant_name
    from deal d join merchant m on m.id = d.merchant_id where d.id = ${id} for update of d`;
  if (!d) throw new Conflict("That deal doesn't exist.");
  return d;
}

/** Put a submitted deal on sale. The business must be approved and able to receive payouts (sample deals excepted). */
export async function approveDeal(sql: postgres.Sql, actor: Actor, id: string): Promise<void> {
  assertAdmin(actor);
  await sql.begin(async (tx) => {
    const d = await lockForReview(tx, id);
    if (d.status !== "pending_approval") throw new Conflict("This deal isn't waiting for review.");
    if (d.merchant_status !== "approved") throw new Conflict("Approve the business first.");
    if (!d.is_sample && d.payout_status !== "active") throw new Conflict("The business hasn't finished setting up payouts with Stripe.");
    await tx`update deal set status = 'active', approved_at = now(), reviewed_by = ${actor.userId}, rejected_reason = null where id = ${id}`;
    await audit(tx, { actor: actor.userId, action: "deal.approve", entityType: "deal", entityId: id, before: { status: d.status }, after: { status: "active" } });
    if (d.merchant_email) {
      await enqueue(tx, { key: `deal:${id}:approved`, kind: "deal_approved", to: d.merchant_email, data: { dealId: id, dealTitle: d.title, businessName: d.merchant_name } });
    }
  });
}

export async function rejectDeal(sql: postgres.Sql, actor: Actor, id: string, reason: string): Promise<void> {
  assertAdmin(actor);
  const r = reason.trim();
  if (!r) throw new Conflict("Give a reason so the business knows what to change.");
  await sql.begin(async (tx) => {
    const d = await lockForReview(tx, id);
    if (d.status !== "pending_approval") throw new Conflict("This deal isn't waiting for review.");
    await tx`update deal set status = 'draft', rejected_reason = ${r}, reviewed_by = ${actor.userId} where id = ${id}`;
    await audit(tx, { actor: actor.userId, action: "deal.reject", entityType: "deal", entityId: id, before: { status: d.status }, after: { status: "draft", reason: r } });
    if (d.merchant_email) {
      await enqueue(tx, { key: `deal:${id}:rejected:${Date.now()}`, kind: "deal_rejected", to: d.merchant_email, data: { dealId: id, dealTitle: d.title, businessName: d.merchant_name, reason: r } });
    }
  });
}

/**
 * Apply a proposed change to a live deal. The URL never changes. Options keep their rows: an option that
 * has sold can't change price, a dropped option is retired (kept for the vouchers already sold), and new
 * options are added.
 */
export async function approveRevision(sql: postgres.Sql, actor: Actor, revisionId: string): Promise<void> {
  assertAdmin(actor);
  await sql.begin(async (tx) => {
    const [rev] = await tx`select * from deal_revision where id = ${revisionId} for update`;
    if (!rev || rev.status !== "pending") throw new Conflict("That change isn't waiting for review.");
    const d = await lockForReview(tx, rev.deal_id);
    const p = rev.proposed as DealInput;
    const existing = await tx`select * from deal_option where deal_id = ${d.id}`;
    const byId = new Map(existing.map((o) => [o.id as string, o]));
    for (const o of p.options) {
      const cur = o.id ? byId.get(o.id) : undefined;
      if (cur && cur.sold_count > 0 && (cur.regular_price_cents !== o.regularCents || cur.deal_price_cents !== o.dealCents)) {
        throw new Conflict(`"${cur.label}" has sold, so its prices can't change. Add a new option instead.`);
      }
      if (cur && o.cap != null && o.cap < cur.sold_count) throw new Conflict(`"${cur.label}" has already sold ${cur.sold_count}.`);
    }
    await tx`update deal set ${dealColumns(tx, p)} where id = ${d.id}`;
    await writeLinks(tx, d.id, d.merchant_id, p, actor);
    const keep = new Set<string>();
    for (const [n, o] of p.options.entries()) {
      if (o.id && byId.has(o.id)) {
        keep.add(o.id);
        await tx`update deal_option set label = ${o.label}, sort_order = ${n}, regular_price_cents = ${o.regularCents},
                   deal_price_cents = ${o.dealCents}, inventory_cap = ${o.cap}, active = true where id = ${o.id}`;
      } else {
        await tx`insert into deal_option (deal_id, label, sort_order, regular_price_cents, deal_price_cents, inventory_cap)
                 values (${d.id}, ${o.label}, ${n}, ${o.regularCents}, ${o.dealCents}, ${o.cap})`;
      }
    }
    for (const o of existing) if (!keep.has(o.id)) await tx`update deal_option set active = false where id = ${o.id}`;
    await tx`update deal_revision set status = 'approved', reviewed_by = ${actor.userId}, reviewed_at = now() where id = ${revisionId}`;
    await audit(tx, { actor: actor.userId, action: "deal.approve_change", entityType: "deal", entityId: d.id, before: { title: d.title }, after: { title: p.title, revisionId } });
  });
}

export async function rejectRevision(sql: postgres.Sql, actor: Actor, revisionId: string, note: string): Promise<void> {
  assertAdmin(actor);
  const n = note.trim();
  if (!n) throw new Conflict("Give a reason so the business knows what to change.");
  await sql.begin(async (tx) => {
    const [rev] = await tx`select * from deal_revision where id = ${revisionId} for update`;
    if (!rev || rev.status !== "pending") throw new Conflict("That change isn't waiting for review.");
    await tx`update deal_revision set status = 'rejected', note = ${n}, reviewed_by = ${actor.userId}, reviewed_at = now() where id = ${revisionId}`;
    await audit(tx, { actor: actor.userId, action: "deal.reject_change", entityType: "deal", entityId: rev.deal_id, after: { revisionId, note: n } });
  });
}
