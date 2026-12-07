import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, startTestDb, type TestDb } from "./harness";
import { onSignIn, type Actor } from "@/lib/auth/access";
import { applyAsMerchant } from "@/lib/merchants/apply";
import { approveMerchant, listMerchantsByStatus, rejectMerchant, suspendMerchant } from "@/lib/admin/merchants";

let db: TestDb;
let admin: Actor;
let stranger: Actor;
const base = {
  businessName: "Teton Float Co", contactName: "Sam", email: "sam@float.example", phone: "(307) 555-0188", website: "",
  town: "jackson-wy", categories: ["things-to-do"], description: "Scenic floats on the Snake River for families.",
  address1: "2 Example St", city: "Jackson", state: "WY", postal: "83001", guidedInPark: false, cuaNumber: "", agree: true,
};
async function apply(name: string) {
  const r = await applyAsMerchant(db.sql, { ...base, businessName: name }, crypto.randomUUID(), []);
  if (!r.ok) throw new Error("apply failed");
  return r.merchantId;
}

beforeAll(async () => {
  db = await startTestDb({ seed: true });
  admin = await onSignIn(db.sql, { id: await createUser(db.sql, "boss@example.com"), email: "boss@example.com" }, ["boss@example.com"]);
  stranger = await onSignIn(db.sql, { id: await createUser(db.sql, "x@example.com"), email: "x@example.com" }, []);
});
afterAll(async () => { await db?.stop(); });

describe("admin business review", () => {
  it("lists applications", async () => {
    const id = await apply("Listed Co");
    expect((await listMerchantsByStatus(db.sql, "applied")).map((m) => m.id)).toContain(id);
  });
  it("refuses non-admins and changes nothing", async () => {
    const id = await apply("Guarded Co");
    await expect(approveMerchant(db.sql, stranger, id)).rejects.toThrow(/access/);
    const [m] = await db.sql`select status from merchant where id = ${id}`;
    expect(m.status).toBe("applied");
  });
  it("approves an application once, with audit and email", async () => {
    const id = await apply("Approved Co");
    await approveMerchant(db.sql, admin, id);
    const [m] = await db.sql`select status, approved_at from merchant where id = ${id}`;
    expect(m.status).toBe("approved");
    expect(m.approved_at).toBeInstanceOf(Date);
    await expect(approveMerchant(db.sql, admin, id)).rejects.toThrow(/already/i);
    const audits = await db.sql`select before, after, actor_user_id from audit_event where entity_id = ${id} and action = 'merchant.approve'`;
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ before: { status: "applied" }, after: { status: "approved" }, actor_user_id: admin.userId });
    const [mail] = await db.sql`select recipient from notification where kind = 'merchant_approved' and payload->>'merchantId' = ${id}`;
    expect(mail.recipient).toBe("sam@float.example");
  });
  it("needs a reason to reject", async () => {
    const id = await apply("Rejected Co");
    await expect(rejectMerchant(db.sql, admin, id, "  ")).rejects.toThrow(/reason/i);
    await rejectMerchant(db.sql, admin, id, "Outside our launch area");
    const [m] = await db.sql`select status, rejected_reason from merchant where id = ${id}`;
    expect(m).toMatchObject({ status: "suspended", rejected_reason: "Outside our launch area" });
  });
  it("suspending a business pauses its live deals", async () => {
    const [m] = await db.sql`select id from merchant where slug = 'hebgen-grill'`;
    await suspendMerchant(db.sql, admin, m.id, "Health inspection");
    const deals = await db.sql`select status from deal where merchant_id = ${m.id}`;
    expect(deals.every((d) => d.status !== "active")).toBe(true);
  });
});
