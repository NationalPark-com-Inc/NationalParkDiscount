import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

describe("signed-out access", () => {
  it.each(["/business/", "/admin/", "/business/deals/new/"])("%s sends you to sign in", async (path) => {
    const res = await fetch(site.base + path, { redirect: "manual" });
    expect([303, 307]).toContain(res.status);
    expect(res.headers.get("location")).toContain(`/sign-in/?next=${encodeURIComponent(path)}`);
  });
  it("shows an email sign-in form that search engines skip", async () => {
    const { status, html } = await site.get("/sign-in/");
    expect(status).toBe(200);
    expect(html).toContain('type="email"');
    expect(html).toMatch(/<meta name="robots" content="[^"]*noindex/);
  });
  it("blocks sign-in pages in robots.txt", async () => {
    expect((await site.get("/robots.txt")).html).toContain("Disallow: /sign-in/");
  });
});

describe("business application page", () => {
  it("renders the application form with a one-time key", async () => {
    const { status, html } = await site.get("/for-businesses/apply/");
    expect(status).toBe(200);
    for (const f of ['name="businessName"', 'name="email"', 'name="town"', 'name="categories"', 'name="agree"', 'name="cuaNumber"', 'name="key"']) {
      expect(html).toContain(f);
    }
    expect(html).toContain("Cody, WY");
  });
  it("links to it from the business page", async () => {
    expect((await site.get("/for-businesses/")).html).toContain('href="/for-businesses/apply/"');
  });
});

describe("Stripe endpoints", () => {
  it("refuses Stripe events when the webhook isn't configured", async () => {
    const res = await fetch(site.base + "/api/stripe/connect-events", { method: "POST", body: "{}" });
    expect(res.status).toBe(503);
  });
  it("won't start payouts setup for a signed-out visitor", async () => {
    const res = await fetch(site.base + "/business/payouts/start/", { method: "POST", redirect: "manual" });
    expect([303, 307]).toContain(res.status);
    expect(res.headers.get("location")).toContain("/sign-in/");
  });
});
