import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asRole, startTestDb, type TestDb } from "./harness";

let db: TestDb;
beforeAll(async () => { db = await startTestDb(); });
afterAll(async () => { await db?.stop(); });

async function makeMerchant(status: "applied" | "approved" = "approved") {
  const [m] = await db.sql`
    insert into merchant (slug, name, status) values (${"m-" + crypto.randomUUID().slice(0, 8)}, 'Test Outfitters', ${status})
    returning id`;
  return m.id as string;
}
async function makeDeal(merchantId: string, status = "active") {
  const [cat] = await db.sql`insert into category (slug, name, sort_order) values (${"c-" + crypto.randomUUID().slice(0, 8)}, 'Cat', 1) returning id`;
  const [d] = await db.sql`
    insert into deal (merchant_id, slug, title, summary, category_id, status, sale_starts_at, sale_ends_at, valid_from, valid_until)
    values (${merchantId}, ${"d-" + crypto.randomUUID().slice(0, 8)}, 'Ride', 'A ride', ${cat.id}, ${status}::deal_status,
            now() - interval '1 day', now() + interval '30 days', current_date, current_date + 90)
    returning id`;
  return d.id as string;
}

describe("marketplace schema", () => {
  it("applies the migration", async () => {
    const tables = await db.sql`select table_name from information_schema.tables where table_schema = 'public'`;
    const names = tables.map((t) => t.table_name);
    for (const t of ["park", "town", "park_town", "category", "merchant", "merchant_location", "merchant_member",
      "deal", "deal_option", "deal_revision", "deal_image", "customer", "orders", "order_line", "inventory_hold",
      "payment", "voucher", "redemption", "refund", "dispute", "transfer", "payout_batch", "notification",
      "audit_event", "stripe_event", "email_subscriber"]) {
      expect(names).toContain(t);
    }
  });

  it("rejects an option whose deal price is not below the regular price", async () => {
    const deal = await makeDeal(await makeMerchant());
    await expect(db.sql`
      insert into deal_option (deal_id, label, regular_price_cents, deal_price_cents) values (${deal}, 'x', 6500, 6500)`)
      .rejects.toThrow(/check/);
    await expect(db.sql`
      insert into deal_option (deal_id, label, regular_price_cents, deal_price_cents) values (${deal}, 'x', 8500, 0)`)
      .rejects.toThrow(/check/);
  });

  it("rejects a deal whose sale ends before it starts", async () => {
    const m = await makeMerchant();
    const [cat] = await db.sql`select id from category limit 1`;
    await expect(db.sql`
      insert into deal (merchant_id, slug, title, summary, category_id, sale_starts_at, sale_ends_at, valid_from, valid_until)
      values (${m}, 'bad-dates', 't', 's', ${cat.id}, now(), now() - interval '1 day', current_date, current_date)`)
      .rejects.toThrow(/check/);
  });

  it("allows only one redemption per voucher", async () => {
    const m = await makeMerchant();
    const deal = await makeDeal(m);
    const [opt] = await db.sql`
      insert into deal_option (deal_id, label, regular_price_cents, deal_price_cents) values (${deal}, '1 hour', 8500, 6500) returning id`;
    const [cust] = await db.sql`insert into customer (email) values ('a@example.com') returning id`;
    const [ord] = await db.sql`
      insert into orders (customer_id, public_ref, status, subtotal_cents, total_cents) values (${cust.id}, 'ORD-1', 'paid', 6500, 6500) returning id`;
    const [line] = await db.sql`
      insert into order_line (order_id, deal_id, deal_option_id, merchant_id, quantity, unit_price_cents, regular_price_cents,
                              commission_bps, commission_per_unit_cents, merchant_net_per_unit_cents, terms_snapshot)
      values (${ord.id}, ${deal}, ${opt.id}, ${m}, 1, 6500, 8500, 1500, 975, 5525, '{}'::jsonb) returning id`;
    const [v] = await db.sql`
      insert into voucher (order_line_id, unit_number, code, token, valid_from, valid_until)
      values (${line.id}, 1, 'NPD-AAAA-BBBB', 'tok-1', current_date, current_date + 90) returning id`;
    await db.sql`insert into redemption (voucher_id, merchant_id) values (${v.id}, ${m})`;
    await expect(db.sql`insert into redemption (voucher_id, merchant_id) values (${v.id}, ${m})`).rejects.toThrow(/unique|duplicate/);
  });

  it("keeps private tables away from anonymous visitors", async () => {
    for (const t of ["merchant_member", "orders", "voucher", "customer", "email_subscriber"]) {
      await expect(asRole(db.sql, "anon", (tx) => tx.unsafe(`select * from ${t}`))).rejects.toThrow(/permission denied/);
    }
    await expect(asRole(db.sql, "anon", (tx) => tx`select stripe_account_id from merchant`)).rejects.toThrow(/permission denied/);
  });

  it("shows anonymous visitors only active deals from approved businesses", async () => {
    const approved = await makeMerchant("approved");
    const pending = await makeMerchant("applied");
    const live = await makeDeal(approved, "active");
    const draft = await makeDeal(approved, "draft");
    const unapproved = await makeDeal(pending, "active");
    const rows = await asRole(db.sql, "anon", (tx) => tx`select id from published_deal`);
    const ids = rows.map((r) => r.id);
    expect(ids).toContain(live);
    expect(ids).not.toContain(draft);
    expect(ids).not.toContain(unapproved);
    const direct = await asRole(db.sql, "anon", (tx) => tx`select id from deal where id = ${draft}`);
    expect(direct).toHaveLength(0);
  });
});
