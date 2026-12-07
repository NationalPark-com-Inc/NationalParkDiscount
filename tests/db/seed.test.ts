import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asRole, startTestDb, type TestDb } from "./harness";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

describe("seed", () => {
  it("loads all 64 parks with the camp site's slugs, two of them launched", async () => {
    const [{ n }] = await db.sql`select count(*)::int as n from park`;
    expect(n).toBe(64);
    const launched = await db.sql`select slug from park where launched order by slug`;
    expect(launched.map((p) => p.slug)).toEqual(["grand-teton", "yellowstone"]);
  });

  it("links the five gateway towns to their parks", async () => {
    const rows = await db.sql`
      select t.slug as town, array_agg(p.slug order by p.slug) as parks
      from town t join park_town pt on pt.town_id = t.id join park p on p.id = pt.park_id
      group by t.slug order by t.slug`;
    expect(Object.fromEntries(rows.map((r) => [r.town, r.parks]))).toEqual({
      "cody-wy": ["yellowstone"],
      "gardiner-mt": ["yellowstone"],
      "jackson-wy": ["grand-teton", "yellowstone"],
      "red-lodge-mt": ["yellowstone"],
      "west-yellowstone-mt": ["yellowstone"],
    });
  });

  it("has the six categories in order", async () => {
    const rows = await db.sql`select slug from category order by sort_order`;
    expect(rows.map((r) => r.slug)).toEqual([
      "things-to-do", "tours-experiences", "dining-drinks", "attractions-entertainment", "shopping", "rentals-camping",
    ]);
  });

  it("marks every merchant and deal as a sample", async () => {
    const [{ m }] = await db.sql`select count(*)::int as m from merchant where not is_sample`;
    const [{ d }] = await db.sql`select count(*)::int as d from deal where not is_sample`;
    expect(m).toBe(0);
    expect(d).toBe(0);
  });

  it("publishes the live sample deals but not the ended or paused ones", async () => {
    const rows = await asRole(db.sql, "anon", (tx) => tx`select slug from published_deal`);
    const slugs = rows.map((r) => r.slug);
    expect(slugs.length).toBeGreaterThanOrEqual(9);
    const hidden = await db.sql`select slug from deal where status in ('paused','expired') or sale_ends_at < now()`;
    expect(hidden.length).toBeGreaterThanOrEqual(2);
    for (const h of hidden) expect(slugs).not.toContain(h.slug);
  });

  it("covers every launch town and every category with a published deal", async () => {
    const towns = await db.sql`
      select t.slug from town t where not exists (
        select 1 from deal_town dt join published_deal d on d.id = dt.deal_id where dt.town_id = t.id)`;
    expect(towns).toHaveLength(0);
    const cats = await db.sql`
      select c.slug from category c where not exists (select 1 from published_deal d where d.category_id = c.id)`;
    expect(cats).toHaveLength(0);
  });

  it("prices the Cody horseback deal as in the brief", async () => {
    const rows = await db.sql`
      select o.label, o.regular_price_cents as r, o.deal_price_cents as d
      from deal_option o join deal on deal.id = o.deal_id
      where deal.slug = 'guided-horseback-riding-cody' order by o.sort_order`;
    expect(rows.map((o) => [o.label, o.r, o.d])).toEqual([
      ["1-hour ride", 8500, 6500],
      ["2-hour ride", 12000, 8900],
      ["Half-day adventure", 20000, 14000],
    ]);
  });

  it("includes a deal with one sold-out option and a deal with every option sold out", async () => {
    const rows = await db.sql`
      select d.slug,
             count(*) filter (where o.inventory_cap is not null and o.sold_count >= o.inventory_cap)::int as sold_out,
             count(*)::int as total
      from published_deal d join deal_option o on o.deal_id = d.id group by d.slug`;
    expect(rows.some((r) => r.sold_out > 0 && r.sold_out < r.total)).toBe(true);
    expect(rows.some((r) => r.sold_out === r.total)).toBe(true);
  });

  it("includes a deal that needs advance scheduling", async () => {
    const [{ n }] = await db.sql`select count(*)::int as n from published_deal where scheduling_required`;
    expect(n).toBeGreaterThan(0);
  });
});
