import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asRole, startTestDb, type TestDb } from "./harness";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

describe("merchant portal schema", () => {
  it("adds payout status, application and rejection fields", async () => {
    const cols = await db.sql`select table_name, column_name from information_schema.columns
      where table_schema = 'public' and (table_name, column_name) in
        (('merchant','payout_status'), ('merchant','application'), ('merchant','rejected_reason'),
         ('deal','rejected_reason'), ('deal','reviewed_by'))`;
    expect(cols).toHaveLength(5);
    const [m] = await db.sql`select payout_status from merchant limit 1`;
    expect(m.payout_status).toBe("not_started");
  });
  it("rejects an unknown payout status", async () => {
    await expect(db.sql`update merchant set payout_status = 'bogus' where slug = 'hebgen-grill'`).rejects.toThrow(/check/);
  });
  it("allows one invite per business and email, ignoring case", async () => {
    const [m] = await db.sql`select id from merchant limit 1`;
    await db.sql`insert into merchant_invite (merchant_id, email, role) values (${m.id}, 'Owner@Example.com', 'owner')`;
    await expect(db.sql`insert into merchant_invite (merchant_id, email, role) values (${m.id}, 'owner@example.com', 'owner')`)
      .rejects.toThrow(/duplicate|unique/);
  });
  it("keeps invites and application keys away from visitors", async () => {
    await expect(asRole(db.sql, "anon", (tx) => tx`select * from merchant_invite`)).rejects.toThrow(/permission denied/);
    await expect(asRole(db.sql, "anon", (tx) => tx`select * from merchant_application_key`)).rejects.toThrow(/permission denied/);
  });
});
