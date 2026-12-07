import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

const cards = (html: string) => html.match(/class="deal-card"/g)?.length ?? 0;
const categoriesOf = (html: string) => [...html.matchAll(/data-category="([^"]+)"/g)].map((m) => m[1]);
const robotsNoindex = (html: string) => /<meta name="robots" content="[^"]*noindex/.test(html);

describe("/deals/", () => {
  it("lists every live deal as a card with a sample tag", async () => {
    const { status, html } = await site.get("/deals/");
    expect(status).toBe(200);
    expect(cards(html)).toBeGreaterThanOrEqual(9);
    expect(html).toContain("Sample offer");
    expect(html).toContain("Save 23%"); // horseback 1-hour: $85 → $65
  });
  it("ignores garbage filters", async () => {
    const { status, html } = await site.get("/deals/?sort=bogus&category=nope&park=x");
    expect(status).toBe(200);
    expect(cards(html)).toBeGreaterThanOrEqual(9);
  });
  it("filters by category", async () => {
    const { html } = await site.get("/deals/?category=dining-drinks");
    const cats = categoriesOf(html);
    expect(cats.length).toBeGreaterThan(0);
    expect(new Set(cats)).toEqual(new Set(["dining-drinks"]));
  });
  it("searches", async () => {
    const { html } = await site.get("/deals/?q=horse");
    expect(cards(html)).toBe(1);
    expect(html).toContain("Guided Horseback Riding Adventures");
  });
  it("shows a helpful empty state", async () => {
    const { status, html } = await site.get("/deals/?q=zzzznothing");
    expect(status).toBe(200);
    expect(html).toContain("No deals match");
  });
});

describe("parks", () => {
  it("lists all 64 parks", async () => {
    const { status, html } = await site.get("/parks/");
    expect(status).toBe(200);
    expect(html.match(/href="\/parks\/[a-z0-9-]+\/"/g)!.length).toBeGreaterThanOrEqual(64);
  });
  it("renders a launch park with its deals and towns", async () => {
    const { status, html } = await site.get("/parks/yellowstone/");
    expect(status).toBe(200);
    expect(cards(html)).toBeGreaterThan(5);
    expect(html).toContain('href="/towns/cody-wy/"');
    expect(robotsNoindex(html)).toBe(false);
  });
  it("keeps parks without deals out of search", async () => {
    const { status, html } = await site.get("/parks/zion/");
    expect(status).toBe(200);
    expect(robotsNoindex(html)).toBe(true);
    expect(html).toContain('href="/parks/yellowstone/"');
  });
  it("404s an unknown park", async () => {
    expect((await site.get("/parks/not-a-park/")).status).toBe(404);
  });
  it("lists a park's deals in one category", async () => {
    const { status, html } = await site.get("/parks/yellowstone/tours-experiences/");
    expect(status).toBe(200);
    expect(new Set(categoriesOf(html))).toEqual(new Set(["tours-experiences"]));
    expect((await site.get("/parks/yellowstone/nope/")).status).toBe(404);
  });
});

describe("towns", () => {
  it("shows a gateway town with its deals", async () => {
    const { status, html } = await site.get("/towns/cody-wy/");
    expect(status).toBe(200);
    expect(html).toContain("Guided Horseback Riding Adventures");
    expect(html).toContain("East Entrance");
  });
  it("404s an unknown town", async () => {
    expect((await site.get("/towns/nowhere-xx/")).status).toBe(404);
  });
});
