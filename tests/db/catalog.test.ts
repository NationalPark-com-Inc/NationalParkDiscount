import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDb, type TestDb } from "./harness";
import {
  getCategory, getDealBySlug, getPark, getTown, hasLiveSampleDeals, listCategories, listDeals,
  listLaunchParks, listParks, listTowns, relatedDeals,
} from "@/lib/catalog/queries";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

describe("places and categories", () => {
  it("lists all parks with deal counts, launch parks first", async () => {
    const parks = await listParks(db.sql);
    expect(parks).toHaveLength(64);
    expect(parks.slice(0, 2).map((p) => p.slug).sort()).toEqual(["grand-teton", "yellowstone"]);
    expect(parks.find((p) => p.slug === "zion")!.dealCount).toBe(0);
    expect(parks.find((p) => p.slug === "yellowstone")!.dealCount).toBeGreaterThan(5);
  });
  it("gets a park, or null for an unknown slug", async () => {
    expect((await getPark(db.sql, "yellowstone"))?.name).toBe("Yellowstone");
    expect(await getPark(db.sql, "not-a-park")).toBeNull();
  });
  it("lists the launch parks", async () => {
    expect((await listLaunchParks(db.sql)).map((p) => p.slug).sort()).toEqual(["grand-teton", "yellowstone"]);
  });
  it("gets a town with its parks", async () => {
    const jackson = await getTown(db.sql, "jackson-wy");
    expect(jackson?.name).toBe("Jackson");
    expect(jackson?.parks.map((p) => p.slug).sort()).toEqual(["grand-teton", "yellowstone"]);
    expect(await getTown(db.sql, "nowhere-xx")).toBeNull();
    expect(await listTowns(db.sql)).toHaveLength(5);
  });
  it("lists categories in order and gets one", async () => {
    expect((await listCategories(db.sql))[0].slug).toBe("things-to-do");
    expect((await getCategory(db.sql, "shopping"))?.name).toBe("Shopping");
    expect(await getCategory(db.sql, "nope")).toBeNull();
  });
});

describe("listDeals", () => {
  it("filters by park", async () => {
    const deals = await listDeals(db.sql, { park: "yellowstone", sort: "relevance" });
    expect(deals.map((d) => d.slug)).toContain("guided-horseback-riding-cody");
    expect(deals.map((d) => d.slug)).not.toContain("string-lake-kayak-rental");
  });
  it("filters by category", async () => {
    const deals = await listDeals(db.sql, { category: "dining-drinks", sort: "relevance" });
    expect(deals.length).toBeGreaterThan(0);
    expect(deals.every((d) => d.categorySlug === "dining-drinks")).toBe(true);
  });
  it("filters by town", async () => {
    const deals = await listDeals(db.sql, { town: "cody-wy", sort: "relevance" });
    expect(deals.every((d) => d.townSlugs.includes("cody-wy"))).toBe(true);
  });
  it("sorts by lowest price", async () => {
    const asc = await listDeals(db.sql, { sort: "price-asc" });
    const prices = asc.map((d) => d.fromPriceCents);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const desc = await listDeals(db.sql, { sort: "price-desc" });
    expect(desc[0].fromPriceCents).toBe(Math.max(...prices));
  });
  it("searches titles and business names", async () => {
    expect((await listDeals(db.sql, { q: "horse", sort: "relevance" })).map((d) => d.slug)).toEqual(["guided-horseback-riding-cody"]);
    expect((await listDeals(db.sql, { q: "Hebgen", sort: "relevance" })).map((d) => d.slug)).toContain("hebgen-grill-dining-credit");
  });
  it("never lists paused or ended deals", async () => {
    const slugs = (await listDeals(db.sql, { sort: "relevance" })).map((d) => d.slug);
    expect(slugs).not.toContain("west-yellowstone-bike-rental");
    expect(slugs).not.toContain("gardiner-fly-fishing-half-day");
  });
  it("prices a card from the cheapest option still for sale", async () => {
    const [raft] = await listDeals(db.sql, { q: "whitewater", sort: "relevance" });
    expect(raft.fromPriceCents).toBe(8500);
    expect(raft.fromRegularCents).toBe(11000);
    expect(raft.soldOut).toBe(false);
    const [museum] = await listDeals(db.sql, { q: "mining history", sort: "relevance" });
    expect(museum.soldOut).toBe(true);
  });
  it("carries sample flag, photo, business and town", async () => {
    const [ride] = await listDeals(db.sql, { q: "horse", sort: "relevance" });
    expect(ride).toMatchObject({ isSample: true, merchantName: "Red Canyon Trail Rides", townNames: ["Cody"] });
    expect(ride.photo.key).toBe("home-teton-trail");
  });
});

describe("getDealBySlug", () => {
  it("returns the full deal with options in order", async () => {
    const d = await getDealBySlug(db.sql, "guided-horseback-riding-cody");
    expect(d?.availability).toBe("available");
    expect(d?.options.map((o) => [o.label, o.regularCents, o.dealCents])).toEqual([
      ["1-hour ride", 8500, 6500], ["2-hour ride", 12000, 8900], ["Half-day adventure", 20000, 14000],
    ]);
    expect(d?.schedulingRequired).toBe(true);
    expect(d?.locations[0].city).toBe("Cody");
    expect(d?.parks.map((p) => p.slug)).toEqual(["yellowstone"]);
  });
  it("marks a sold-out option but keeps the deal available", async () => {
    const d = await getDealBySlug(db.sql, "yellowstone-river-whitewater-float");
    expect(d?.availability).toBe("available");
    expect(d?.options.find((o) => o.label === "2-hour family float")?.soldOut).toBe(true);
  });
  it("reports ended, paused and sold-out deals", async () => {
    expect((await getDealBySlug(db.sql, "gardiner-fly-fishing-half-day"))?.availability).toBe("ended");
    expect((await getDealBySlug(db.sql, "west-yellowstone-bike-rental"))?.availability).toBe("paused");
    expect((await getDealBySlug(db.sql, "red-lodge-mining-history-museum"))?.availability).toBe("sold_out");
  });
  it("hides drafts and unknown slugs", async () => {
    await db.sql`update deal set status = 'draft' where slug = 'moose-flats-bakery-credit'`;
    expect(await getDealBySlug(db.sql, "moose-flats-bakery-credit")).toBeNull();
    await db.sql`update deal set status = 'active' where slug = 'moose-flats-bakery-credit'`;
    expect(await getDealBySlug(db.sql, "no-such-deal")).toBeNull();
  });
  it("hides deals from businesses that aren't approved", async () => {
    await db.sql`update merchant set status = 'suspended' where slug = 'hebgen-grill'`;
    expect(await getDealBySlug(db.sql, "hebgen-grill-dining-credit")).toBeNull();
    await db.sql`update merchant set status = 'approved' where slug = 'hebgen-grill'`;
  });
});

describe("related and sample checks", () => {
  it("finds related live deals nearby, excluding the deal itself", async () => {
    const d = (await getDealBySlug(db.sql, "guided-horseback-riding-cody"))!;
    const related = await relatedDeals(db.sql, d, 3);
    expect(related.length).toBeGreaterThan(0);
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related.map((r) => r.slug)).not.toContain(d.slug);
  });
  it("knows when sample deals are live", async () => {
    expect(await hasLiveSampleDeals(db.sql)).toBe(true);
  });
});
