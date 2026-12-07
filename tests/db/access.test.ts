import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, startTestDb, type TestDb } from "./harness";
import { canManageMerchant, isOwner, loadActor, onSignIn } from "@/lib/auth/access";

let db: TestDb;
let merchantId: string;
beforeAll(async () => {
  db = await startTestDb({ seed: true });
  [{ id: merchantId }] = await db.sql`select id from merchant where slug = 'red-canyon-trail-rides'`;
  await db.sql`insert into merchant_invite (merchant_id, email, role) values (${merchantId}, 'Owner@RedCanyon.example', 'owner')`;
});
afterAll(async () => { await db?.stop(); });

describe("onSignIn", () => {
  it("accepts a matching invite once, ignoring email case", async () => {
    const id = await createUser(db.sql, "owner@redcanyon.example");
    const a = await onSignIn(db.sql, { id, email: "owner@redcanyon.example" }, []);
    expect(a.memberships).toEqual([{ merchantId, role: "owner" }]);
    expect(a.isAdmin).toBe(false);
    const again = await onSignIn(db.sql, { id, email: "owner@redcanyon.example" }, []);
    expect(again.memberships).toHaveLength(1);
    const [inv] = await db.sql`select accepted_by, accepted_at from merchant_invite where merchant_id = ${merchantId}`;
    expect(inv.accepted_by).toBe(id);
  });
  it("gives no membership to someone without an invite", async () => {
    const id = await createUser(db.sql, "stranger@example.com");
    const a = await onSignIn(db.sql, { id, email: "stranger@example.com" }, []);
    expect(a.memberships).toEqual([]);
  });
  it("grants and revokes admin from the configured list", async () => {
    const id = await createUser(db.sql, "boss@example.com");
    expect((await onSignIn(db.sql, { id, email: "boss@example.com" }, ["BOSS@example.com"])).isAdmin).toBe(true);
    expect((await loadActor(db.sql, id, "boss@example.com")).isAdmin).toBe(true);
    expect((await onSignIn(db.sql, { id, email: "boss@example.com" }, [])).isAdmin).toBe(false);
  });
});

describe("permission helpers", () => {
  it("lets admins and members manage a business, and only owners own it", () => {
    const member = { userId: "u", email: "e", isAdmin: false, memberships: [{ merchantId: "m1", role: "staff" as const }] };
    expect(canManageMerchant(member, "m1")).toBe(true);
    expect(canManageMerchant(member, "m2")).toBe(false);
    expect(isOwner(member, "m1")).toBe(false);
    const admin = { ...member, isAdmin: true, memberships: [] };
    expect(canManageMerchant(admin, "m2")).toBe(true);
    expect(isOwner(admin, "m2")).toBe(true);
  });
});
