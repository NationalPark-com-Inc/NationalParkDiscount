import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDb, type TestDb } from "./harness";
import { applyAsMerchant } from "@/lib/merchants/apply";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

const input = {
  businessName: "Elk Ridge Outfitters", contactName: "Pat Doe", email: "pat@elkridge.example", phone: "(307) 555-0199",
  website: "", town: "cody-wy", categories: ["things-to-do"], description: "Guided trail rides in the Absaroka foothills.",
  address1: "1 Example Rd", city: "Cody", state: "WY", postal: "82414", guidedInPark: true, cuaNumber: "CUA-YELL-123", agree: true,
};
const admins = ["ops@example.com", "eric@example.com"];

describe("applyAsMerchant", () => {
  it("creates one applied business with its location, owner invite, emails and audit entry", async () => {
    const r = await applyAsMerchant(db.sql, input, "key-1", admins);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const [m] = await db.sql`select * from merchant where id = ${r.merchantId}`;
    expect(m).toMatchObject({ name: "Elk Ridge Outfitters", slug: "elk-ridge-outfitters", status: "applied", is_sample: false, payout_status: "not_started" });
    expect(m.application).toMatchObject({ contactName: "Pat Doe", cuaNumber: "CUA-YELL-123", categories: ["things-to-do"] });
    const [loc] = await db.sql`select l.*, t.slug as town from merchant_location l join town t on t.id = l.town_id where merchant_id = ${r.merchantId}`;
    expect(loc).toMatchObject({ city: "Cody", town: "cody-wy" });
    const invites = await db.sql`select email, role from merchant_invite where merchant_id = ${r.merchantId}`;
    expect(invites).toEqual([{ email: "pat@elkridge.example", role: "owner" }]);
    const mails = await db.sql`select kind, recipient from notification where payload->>'merchantId' = ${r.merchantId} order by recipient`;
    expect(mails.map((x) => [x.kind, x.recipient])).toEqual([
      ["admin_new_application", "eric@example.com"],
      ["admin_new_application", "ops@example.com"],
      ["merchant_application_received", "pat@elkridge.example"],
    ]);
    const [{ n }] = await db.sql`select count(*)::int as n from audit_event where entity_id = ${r.merchantId} and action = 'merchant.apply'`;
    expect(n).toBe(1);
  });
  it("treats a repeated submission as the same application", async () => {
    const a = await applyAsMerchant(db.sql, { ...input, businessName: "Twice Co" }, "key-2", admins);
    const b = await applyAsMerchant(db.sql, { ...input, businessName: "Twice Co" }, "key-2", admins);
    expect(a.ok && b.ok && a.merchantId === b.merchantId).toBe(true);
    const [{ n }] = await db.sql`select count(*)::int as n from merchant where name = 'Twice Co'`;
    expect(n).toBe(1);
  });
  it("gives a second business with the same name its own address", async () => {
    const r = await applyAsMerchant(db.sql, input, "key-3", admins);
    if (!r.ok) throw new Error("expected ok");
    const [m] = await db.sql`select slug from merchant where id = ${r.merchantId}`;
    expect(m.slug).toBe("elk-ridge-outfitters-2");
  });
  it("writes nothing when the application is invalid", async () => {
    const before = (await db.sql`select count(*)::int as n from merchant`)[0].n;
    const r = await applyAsMerchant(db.sql, { ...input, agree: false }, "key-4", admins);
    expect(r.ok).toBe(false);
    expect((await db.sql`select count(*)::int as n from merchant`)[0].n).toBe(before);
  });
});
