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
