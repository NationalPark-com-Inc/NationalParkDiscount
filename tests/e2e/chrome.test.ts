import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

describe("site chrome", () => {
  it("renders the network wordmark, nav, sample banner and NPS line", async () => {
    const { status, html } = await site.get("/");
    expect(status).toBe(200);
    expect(html).toContain("NationalPark<em>Discounts</em>.com");
    expect(html).toContain('href="/deals/"');
    expect(html).toContain("Preview site.");
    expect(html).toContain("Not affiliated with or endorsed by the National Park Service");
    expect(html).toContain("nationalparksummercamp.com");
  });
  it("hides the sample banner once no sample deals are live", async () => {
    await site.db.sql`update deal set status = 'paused' where is_sample`;
    const { html } = await site.get("/");
    expect(html).not.toContain("Preview site.");
    await site.db.sql`update deal set status = 'active' where is_sample and slug not in ('west-yellowstone-bike-rental', 'gardiner-fly-fishing-half-day')`;
    await site.db.sql`update deal set status = 'expired' where slug = 'gardiner-fly-fishing-half-day'`;
  });
});
