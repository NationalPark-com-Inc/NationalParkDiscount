import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

const noindex = (html: string) => /<meta name="robots" content="[^"]*noindex/.test(html);
const enabledBuy = (html: string) => /<button[^>]*data-buy="true"(?![^>]*disabled)[^>]*>/.test(html);

describe("deal page", () => {
  it("shows every option with real prices and savings", async () => {
    const { status, html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(status).toBe(200);
    for (const s of ["1-hour ride", "2-hour ride", "Half-day adventure", "$65", "$85", "Save 23%", "Save 25%", "Save 30%"]) {
      expect(html).toContain(s);
    }
    expect(noindex(html)).toBe(true); // sample deals stay out of search
  });
  it("puts the scheduling notice before the buy button", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    const notice = html.indexOf("Book ahead with the business");
    const buy = html.indexOf('data-buy="true"');
    expect(notice).toBeGreaterThan(-1);
    expect(notice).toBeLessThan(buy);
  });
  it("puts the purchase panel right after the photo, before the details (phone order)", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    const gallery = html.indexOf('class="deal-gallery"');
    const panel = html.indexOf('class="purchase"');
    const about = html.indexOf('id="about"');
    expect(gallery).toBeLessThan(panel);
    expect(panel).toBeLessThan(about);
  });
  it("never lets anyone buy a sample", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(html).toContain("Sample offer — not for sale");
    expect(enabledBuy(html)).toBe(false);
  });
  it("shows the business, address, phone and directions", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(html).toContain("Red Canyon Trail Rides");
    expect(html).toContain("100 Example Ranch Rd");
    expect(html).toContain('href="tel:+13075550101"');
    expect(html).toContain("https://www.google.com/maps/dir/?api=1&amp;destination=");
  });
  it("links breadcrumbs to the park, town and category", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(html).toContain('href="/parks/yellowstone/"');
    expect(html).toContain('href="/towns/cody-wy/"');
    expect(html).toContain('href="/parks/yellowstone/things-to-do/"');
  });
  it("disables a sold-out option", async () => {
    const { html } = await site.get("/deals/yellowstone-river-whitewater-float/");
    expect(html).toMatch(/data-label="2-hour family float"[^>]*disabled/);
    expect(html).not.toMatch(/data-label="Half-day whitewater"[^>]*disabled/);
  });
  it("explains an ended deal and hides it from search", async () => {
    const { status, html } = await site.get("/deals/gardiner-fly-fishing-half-day/");
    expect(status).toBe(200);
    expect(html).toContain("This deal has ended");
    expect(noindex(html)).toBe(true);
    expect(enabledBuy(html)).toBe(false);
  });
  it("explains a paused deal", async () => {
    const { html } = await site.get("/deals/west-yellowstone-bike-rental/");
    expect(html).toContain("isn’t on sale right now");
    expect(noindex(html)).toBe(true);
  });
  it("explains a sold-out deal", async () => {
    const { html } = await site.get("/deals/red-lodge-mining-history-museum/");
    expect(html).toContain("This deal has sold out");
  });
  it("404s an unknown deal", async () => {
    expect((await site.get("/deals/no-such-deal/")).status).toBe(404);
  });
});
