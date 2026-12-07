// Businesses create and edit their deals here. Every function checks the actor itself.
import type postgres from "postgres";
import { audit } from "@/lib/audit";
import { assertCanManage, Conflict, Forbidden, type Actor } from "@/lib/auth/access";
import { enqueue } from "@/lib/notify";
import { photoFor } from "@/lib/photos";
import { slugify } from "@/lib/slug";
import type { DealInput } from "./form";

type Tx = postgres.TransactionSql;

const PARK_TZ = "America/Denver";

async function uniqueDealSlug(tx: Tx, title: string, exceptId?: string): Promise<string> {
  const base = slugify(title);
  const rows = await tx`select slug from deal where (slug = ${base} or slug like ${base + "-%"}) ${exceptId ? tx`and id <> ${exceptId}` : tx``}`;
  const used = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** Fields of the deal row itself. Dates are park-time calendar days: sales run from the start of the first day to the end of the last. */
export function dealColumns(tx: Tx, i: DealInput) {
  return tx`
    title = ${i.title}, summary = ${i.summary}, category_id = (select id from category where slug = ${i.category}),
    description = ${i.description}, included = ${i.included}, not_included = ${i.notIncluded},
    duration = ${i.duration}, good_for = ${i.goodFor}, practical_info = ${i.practicalInfo}, restrictions = ${i.restrictions},
    cancellation_policy = ${i.cancellation}, redemption_instructions = ${i.redemption},
    scheduling_required = ${i.scheduling}, scheduling_instructions = ${i.schedulingInstructions},
    sale_starts_at = (${i.saleStart}::date::timestamp at time zone ${PARK_TZ}),
    sale_ends_at = ((${i.saleEnd}::date + 1)::timestamp at time zone ${PARK_TZ}) - interval '1 second',
    valid_from = ${i.validFrom}::date, valid_until = ${i.validUntil}::date, blackout_dates = ${i.blackout},
    max_per_order = ${i.maxPerOrder}`;
}

/** Towns, the parks those towns serve, the business's locations and the photo. */
export async function writeLinks(tx: Tx, dealId: string, merchantId: string, i: DealInput, actor: Actor) {
  await tx`delete from deal_town where deal_id = ${dealId}`;
  await tx`delete from deal_park where deal_id = ${dealId}`;
  await tx`delete from deal_location where deal_id = ${dealId}`;
  await tx`delete from deal_image where deal_id = ${dealId}`;
  await tx`insert into deal_town (deal_id, town_id) select ${dealId}, id from town where slug = any(${i.towns})`;
  await tx`
    insert into deal_park (deal_id, park_id)
    select distinct ${dealId}::uuid, pt.park_id from park_town pt join town t on t.id = pt.town_id where t.slug = any(${i.towns})`;
  await tx`insert into deal_location (deal_id, location_id) select ${dealId}, id from merchant_location where merchant_id = ${merchantId}`;
  const p = photoFor(i.photo);
  await tx`
    insert into deal_image (deal_id, photo, alt, credit, license, source_url, rights_confirmed_by, rights_confirmed_at, sort_order)
    values (${dealId}, ${i.photo}, ${p.alt}, ${p.credit}, ${p.license}, ${p.source}, ${actor.userId}, now(), 0)`;
}

async function writeOptions(tx: Tx, dealId: string, i: DealInput) {
  await tx`delete from deal_option where deal_id = ${dealId}`;
  for (const [n, o] of i.options.entries()) {
    await tx`
      insert into deal_option (deal_id, label, sort_order, regular_price_cents, deal_price_cents, inventory_cap)
      values (${dealId}, ${o.label}, ${n}, ${o.regularCents}, ${o.dealCents}, ${o.cap})`;
  }
}

async function lockDeal(tx: Tx, actor: Actor, dealId: string) {
  if (!/^[0-9a-f-]{36}$/.test(dealId)) throw new Forbidden();
  const [d] = await tx`select * from deal where id = ${dealId} for update`;
  if (!d) throw new Forbidden();
  assertCanManage(actor, d.merchant_id);
  return d;
}

export async function createDraft(sql: postgres.Sql, actor: Actor, merchantId: string, i: DealInput): Promise<string> {
  assertCanManage(actor, merchantId);
  return sql.begin(async (tx) => {
    const [m] = await tx`select status from merchant where id = ${merchantId}`;
    if (!m) throw new Forbidden();
    if (m.status === "suspended") throw new Conflict("This business can't create deals right now.");
    const slug = await uniqueDealSlug(tx, i.title);
    const [d] = await tx`
      insert into deal (merchant_id, slug, title, summary, category_id, sale_starts_at, sale_ends_at, valid_from, valid_until, status)
      values (${merchantId}, ${slug}, ${i.title}, ${i.summary}, (select id from category where slug = ${i.category}),
              now(), now() + interval '1 day', current_date, current_date, 'draft')
      returning id`;
    const id = d.id as string;
    await tx`update deal set ${dealColumns(tx, i)} where id = ${id}`;
    await writeLinks(tx, id, merchantId, i, actor);
    await writeOptions(tx, id, i);
    await audit(tx, { actor: actor.userId, action: "deal.create", entityType: "deal", entityId: id, after: { title: i.title, status: "draft" } });
    return id;
  });
}

/**
 * Drafts and deals waiting for review change in place. A deal that has been on sale (active, paused
 * or ended) never changes directly: the edit becomes a revision an admin must approve, so nothing a
 * customer bought changes under them.
 */
export async function updateDeal(sql: postgres.Sql, actor: Actor, dealId: string, i: DealInput): Promise<"updated" | "revision"> {
  return sql.begin(async (tx) => {
    const d = await lockDeal(tx, actor, dealId);
    if (d.status === "draft" || d.status === "pending_approval") {
      const slug = await uniqueDealSlug(tx, i.title, dealId);
      await tx`update deal set ${dealColumns(tx, i)}, slug = ${slug} where id = ${dealId}`;
      await writeLinks(tx, dealId, d.merchant_id, i, actor);
      await writeOptions(tx, dealId, i);
      await audit(tx, { actor: actor.userId, action: "deal.update", entityType: "deal", entityId: dealId, before: { title: d.title }, after: { title: i.title } });
      return "updated" as const;
    }
    await tx`update deal_revision set status = 'rejected', note = 'Replaced by a newer change', reviewed_at = now()
             where deal_id = ${dealId} and status = 'pending'`;
    const [r] = await tx`
      insert into deal_revision (deal_id, proposed, submitted_by) values (${dealId}, ${tx.json(i as unknown as postgres.JSONValue)}, ${actor.userId})
      returning id`;
    await audit(tx, { actor: actor.userId, action: "deal.propose_change", entityType: "deal", entityId: dealId, after: { revisionId: r.id } });
    return "revision" as const;
  });
}

export async function submitDeal(sql: postgres.Sql, actor: Actor, dealId: string, adminEmails: string[]): Promise<void> {
  await sql.begin(async (tx) => {
    const d = await lockDeal(tx, actor, dealId);
    if (d.status !== "draft") throw new Conflict(d.status === "pending_approval" ? "This deal is already waiting for review." : "Only drafts can be submitted.");
    const [m] = await tx`select name, status from merchant where id = ${d.merchant_id}`;
    if (m.status === "suspended") throw new Conflict("This business can't submit deals right now.");
    const [{ n }] = await tx`select count(*)::int as n from deal_option where deal_id = ${dealId} and active`;
    if (n === 0) throw new Conflict("Add at least one option before submitting.");
    await tx`update deal set status = 'pending_approval', submitted_at = now(), rejected_reason = null where id = ${dealId}`;
    for (const admin of adminEmails.map((x) => x.trim().toLowerCase()).filter(Boolean)) {
      await enqueue(tx, { key: `deal:${dealId}:submitted:${Date.now()}:${admin}`, kind: "deal_submitted_admin", to: admin, data: { dealId, dealTitle: d.title, businessName: m.name } });
    }
    await audit(tx, { actor: actor.userId, action: "deal.submit", entityType: "deal", entityId: dealId, before: { status: "draft" }, after: { status: "pending_approval" } });
  });
}

export async function pauseDeal(sql: postgres.Sql, actor: Actor, dealId: string): Promise<void> {
  await sql.begin(async (tx) => {
    const d = await lockDeal(tx, actor, dealId);
    if (d.status !== "active") throw new Conflict("Only a deal on sale can be paused.");
    await tx`update deal set status = 'paused' where id = ${dealId}`;
    await audit(tx, { actor: actor.userId, action: "deal.pause", entityType: "deal", entityId: dealId, before: { status: "active" }, after: { status: "paused" } });
  });
}

export async function resumeDeal(sql: postgres.Sql, actor: Actor, dealId: string): Promise<void> {
  await sql.begin(async (tx) => {
    const d = await lockDeal(tx, actor, dealId);
    if (d.status !== "paused" || !d.approved_at) throw new Conflict("Only a paused, approved deal can be resumed.");
    const [m] = await tx`select status from merchant where id = ${d.merchant_id}`;
    if (m.status !== "approved") throw new Conflict("The business isn't approved to sell right now.");
    if (new Date(d.sale_ends_at) <= new Date()) throw new Conflict("This deal's sale period has ended.");
    await tx`update deal set status = 'active' where id = ${dealId}`;
    await audit(tx, { actor: actor.userId, action: "deal.resume", entityType: "deal", entityId: dealId, before: { status: "paused" }, after: { status: "active" } });
  });
}

export type MerchantDealRow = {
  id: string; slug: string; title: string; status: string; rejectedReason: string | null; sold: number;
  saleEndsAt: Date; hasPendingChange: boolean; isSample: boolean;
};

export async function listMerchantDeals(sql: postgres.Sql, actor: Actor, merchantId: string): Promise<MerchantDealRow[]> {
  assertCanManage(actor, merchantId);
  const rows = await sql`
    select d.id, d.slug, d.title, d.status, d.rejected_reason, d.sale_ends_at, d.is_sample,
      coalesce((select sum(sold_count) from deal_option o where o.deal_id = d.id), 0)::int as sold,
      exists (select 1 from deal_revision r where r.deal_id = d.id and r.status = 'pending') as pending_change
    from deal d where d.merchant_id = ${merchantId} order by d.updated_at desc`;
  return rows.map((r) => ({
    id: r.id, slug: r.slug, title: r.title, status: r.status, rejectedReason: r.rejected_reason, sold: r.sold,
    saleEndsAt: r.sale_ends_at, hasPendingChange: r.pending_change, isSample: r.is_sample,
  }));
}

export type DealForEdit = { id: string; merchantId: string; status: string; rejectedReason: string | null; slug: string; input: DealInput; pendingChange: boolean };

/** A deal in the form's shape, for its business (or an admin). Sale dates come back as park-time days. */
export async function getDealForEdit(sql: postgres.Sql, actor: Actor, dealId: string): Promise<DealForEdit | null> {
  if (!/^[0-9a-f-]{36}$/.test(dealId)) return null;
  const [d] = await sql`
    select d.*, c.slug as category_slug,
      to_char(d.sale_starts_at at time zone ${PARK_TZ}, 'YYYY-MM-DD') as sale_start,
      to_char(d.sale_ends_at at time zone ${PARK_TZ}, 'YYYY-MM-DD') as sale_end,
      d.valid_from::text as vf, d.valid_until::text as vu,
      (select photo from deal_image i where i.deal_id = d.id order by sort_order limit 1) as photo,
      exists (select 1 from deal_revision r where r.deal_id = d.id and r.status = 'pending') as pending_change
    from deal d join category c on c.id = d.category_id where d.id = ${dealId}`;
  if (!d) return null;
  assertCanManage(actor, d.merchant_id);
  const towns = await sql`select t.slug from deal_town dt join town t on t.id = dt.town_id where dt.deal_id = ${dealId} order by t.slug`;
  const options = await sql`select * from deal_option where deal_id = ${dealId} and active order by sort_order`;
  return {
    id: d.id, merchantId: d.merchant_id, status: d.status, rejectedReason: d.rejected_reason, slug: d.slug, pendingChange: d.pending_change,
    input: {
      title: d.title, summary: d.summary, category: d.category_slug, towns: towns.map((t) => t.slug), description: d.description,
      included: d.included, notIncluded: d.not_included, duration: d.duration, goodFor: d.good_for, practicalInfo: d.practical_info,
      restrictions: d.restrictions, cancellation: d.cancellation_policy ?? "", redemption: d.redemption_instructions ?? "",
      scheduling: d.scheduling_required, schedulingInstructions: d.scheduling_instructions,
      saleStart: d.sale_start, saleEnd: d.sale_end, validFrom: d.vf, validUntil: d.vu, blackout: d.blackout_dates,
      maxPerOrder: d.max_per_order, photo: d.photo ?? "yellowstone", rightsConfirmed: true,
      options: options.map((o) => ({ id: o.id, label: o.label, regularCents: o.regular_price_cents, dealCents: o.deal_price_cents, cap: o.inventory_cap })),
    },
  };
}
