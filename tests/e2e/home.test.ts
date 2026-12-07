import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSite, type TestSite } from "./server";

let site: TestSite;
beforeAll(async () => { site = await startSite(); }, 300_000);
afterAll(async () => { await site?.stop(); });

describe("home page", () => {
  it("has the selector, search, categories, destinations, deals and signup", async () => {
    const { status, html } = await site.get("/");
    expect(status).toBe(200);
    expect(html).toContain('action="/go/"');           // park/town selector + search
    expect(html).toContain('name="q"');
    expect(html).toContain('href="/parks/yellowstone/tours-experiences/"');
    expect(html).toContain('href="/towns/jackson-wy/"');
    expect(html.match(/class="deal-card"/g)!.length).toBeGreaterThanOrEqual(6);
    expect(html).toContain('name="consent"');
  });
  it("sends the destination selector to the right page", async () => {
    const park = await fetch(site.base + "/go/?to=park:grand-teton", { redirect: "manual" });
    expect(park.status).toBeGreaterThanOrEqual(300);
    expect(park.headers.get("location")).toMatch(/\/parks\/grand-teton\/$/);
    const town = await fetch(site.base + "/go/?to=town:cody-wy", { redirect: "manual" });
    expect(town.headers.get("location")).toMatch(/\/towns\/cody-wy\/$/);
    const junk = await fetch(site.base + "/go/?to=http://evil.example", { redirect: "manual" });
    expect(junk.headers.get("location")).toMatch(/\/deals\/$/);
    const search = await fetch(site.base + "/go/?to=town:cody-wy&q=horse", { redirect: "manual" });
    expect(search.headers.get("location")).toMatch(/\/deals\/\?q=horse&town=cody-wy$/);
  });
});
