import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

const noindex = (html: string) => /<meta name="robots" content="[^"]*noindex/.test(html);
const SITE = "https://www.nationalparkdiscounts.com";

describe("robots.txt", () => {
  it("blocks private and utility paths and points to the sitemap", async () => {
    const { status, html } = await site.get("/robots.txt");
    expect(status).toBe(200);
    for (const p of ["/checkout/", "/orders/", "/v/", "/account/", "/business/", "/admin/", "/go/"]) {
      expect(html).toContain(`Disallow: ${p}`);
    }
    expect(html).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});

describe("sitemap.xml", () => {
  it("lists pages with live deals only", async () => {
    const { status, html } = await site.get("/sitemap.xml");
    expect(status).toBe(200);
    expect(html).toContain(`<loc>${SITE}/</loc>`);
    expect(html).toContain(`<loc>${SITE}/parks/yellowstone/</loc>`);
    expect(html).toContain(`<loc>${SITE}/towns/cody-wy/</loc>`);
    expect(html).toContain(`<loc>${SITE}/parks/yellowstone/tours-experiences/</loc>`);
    expect(html).not.toContain(`${SITE}/parks/zion/`);
    expect(html).not.toContain("gardiner-fly-fishing-half-day");
  });
  it("leaves sample deals out", async () => {
    const { html } = await site.get("/sitemap.xml");
    expect(html).not.toContain("/deals/guided-horseback-riding-cody/");
  });
  it("includes a real live deal", async () => {
    await site.db.sql`update deal set is_sample = false where slug = 'hebgen-grill-dining-credit'`;
    const { html } = await site.get("/sitemap.xml");
    expect(html).toContain(`<loc>${SITE}/deals/hebgen-grill-dining-credit/</loc>`);
    await site.db.sql`update deal set is_sample = true where slug = 'hebgen-grill-dining-credit'`;
  });
});

describe("deal page SEO", () => {
  it("has a canonical URL and breadcrumbs data", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(html).toContain(`<link rel="canonical" href="${SITE}/deals/guided-horseback-riding-cody/"`);
    expect(html).toContain('"@type":"BreadcrumbList"');
  });
  it("keeps sample deals out of search and never marks them up as products", async () => {
    const { html } = await site.get("/deals/guided-horseback-riding-cody/");
    expect(noindex(html)).toBe(true);
    expect(html).not.toContain('"@type":"Product"');
  });
  it("marks up a real deal as a product with offers and no ratings", async () => {
    await site.db.sql`update deal set is_sample = false where slug = 'hebgen-grill-dining-credit'`;
    const { html } = await site.get("/deals/hebgen-grill-dining-credit/");
    expect(noindex(html)).toBe(false);
    expect(html).toContain('"@type":"Product"');
    expect(html).toContain('"lowPrice":"40.00"');
    expect(html).not.toMatch(/aggregateRating|"review"/i);
    await site.db.sql`update deal set is_sample = true where slug = 'hebgen-grill-dining-credit'`;
  });
});

describe("info pages", () => {
  it("serves the business, how-it-works and help pages", async () => {
    for (const p of ["/for-businesses/", "/how-it-works/", "/help/"]) {
      const { status, html } = await site.get(p);
      expect(status, p).toBe(200);
      expect(noindex(html), p).toBe(false);
    }
    const { html } = await site.get("/for-businesses/");
    expect(html).toContain("15%");
  });
  it("keeps draft legal pages and the account page out of search", async () => {
    for (const p of ["/terms/", "/privacy/", "/account/"]) {
      const { status, html } = await site.get(p);
      expect(status, p).toBe(200);
      expect(noindex(html), p).toBe(true);
    }
    expect((await site.get("/terms/")).html).toContain("Draft");
  });
  it("has a branded 404", async () => {
    const { status, html } = await site.get("/nothing-here/");
    expect(status).toBe(404);
    expect(html).toContain("NationalPark<em>Discounts</em>.com");
    expect(html).toContain('href="/deals/"');
  });
});
