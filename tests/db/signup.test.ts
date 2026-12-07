import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDb, type TestDb } from "./harness";
import { subscribe } from "@/lib/signup";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

const count = async () => (await db.sql`select count(*)::int as n from email_subscriber`)[0].n as number;

describe("subscribe", () => {
  it("refuses without consent and stores nothing", async () => {
    expect(await subscribe(db.sql, { email: "a@example.com", destination: null, consent: false })).toBe("no-consent");
    expect(await count()).toBe(0);
  });
  it("rejects a malformed email", async () => {
    expect(await subscribe(db.sql, { email: "not-an-email", destination: null, consent: true })).toBe("invalid");
    expect(await count()).toBe(0);
  });
  it("rejects an unknown destination", async () => {
    expect(await subscribe(db.sql, { email: "a@example.com", destination: "atlantis", consent: true })).toBe("invalid");
  });
  it("stores a consented signup once, even if repeated", async () => {
    expect(await subscribe(db.sql, { email: "A@Example.com ", destination: "yellowstone", consent: true })).toBe("ok");
    expect(await subscribe(db.sql, { email: "a@example.com", destination: "yellowstone", consent: true })).toBe("ok");
    const rows = await db.sql`select email, destination, consented_at from email_subscriber`;
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe("a@example.com");
    expect(rows[0].consented_at).toBeInstanceOf(Date);
  });
  it("accepts a town as the destination", async () => {
    expect(await subscribe(db.sql, { email: "b@example.com", destination: "cody-wy", consent: true })).toBe("ok");
  });
});
