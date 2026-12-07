import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDb, type TestDb } from "./harness";
import { audit } from "@/lib/audit";
import { enqueue, sendPending, type NotificationKind } from "@/lib/notify";
import { renderEmail } from "@/lib/email/templates";

let db: TestDb;
beforeAll(async () => { db = await startTestDb(); });
afterAll(async () => { await db?.stop(); });

describe("audit", () => {
  it("records actor, action, entity and before/after", async () => {
    const id = crypto.randomUUID();
    await db.sql.begin((tx) => audit(tx, { actor: null, action: "merchant.approve", entityType: "merchant", entityId: id, before: { status: "applied" }, after: { status: "approved" } }));
    const [row] = await db.sql`select * from audit_event where entity_id = ${id}`;
    expect(row).toMatchObject({ action: "merchant.approve", entity_type: "merchant", before: { status: "applied" }, after: { status: "approved" } });
  });
});

describe("notifications", () => {
  it("queues a notification once per key", async () => {
    const first = await db.sql.begin((tx) => enqueue(tx, { key: "k1", kind: "merchant_approved", to: "a@example.com", data: { businessName: "X" } }));
    const second = await db.sql.begin((tx) => enqueue(tx, { key: "k1", kind: "merchant_approved", to: "a@example.com", data: { businessName: "X" } }));
    expect([first, second]).toEqual([true, false]);
    const [{ n }] = await db.sql`select count(*)::int as n from notification where idempotency_key = 'k1'`;
    expect(n).toBe(1);
  });
  it("sends unsent notifications once and stamps them", async () => {
    await db.sql.begin((tx) => enqueue(tx, { key: "k2", kind: "deal_approved", to: "b@example.com", data: { businessName: "Y", dealTitle: "Ride" } }));
    const sent: { to: string; subject: string }[] = [];
    const transport = async (m: { to: string; subject: string; text: string }) => { sent.push(m); };
    const n1 = await sendPending(db.sql, transport);
    const n2 = await sendPending(db.sql, transport);
    expect(n1).toBeGreaterThanOrEqual(1);
    expect(n2).toBe(0);
    expect(sent.filter((m) => m.to === "b@example.com")).toHaveLength(1);
    const [row] = await db.sql`select sent_at from notification where idempotency_key = 'k2'`;
    expect(row.sent_at).toBeInstanceOf(Date);
  });
  it("leaves a notification unsent when the transport fails", async () => {
    await db.sql.begin((tx) => enqueue(tx, { key: "k3", kind: "deal_rejected", to: "c@example.com", data: { businessName: "Z", dealTitle: "Ride", reason: "Photos" } }));
    await sendPending(db.sql, async (m) => { if (m.to === "c@example.com") throw new Error("down"); });
    const [row] = await db.sql`select sent_at from notification where idempotency_key = 'k3'`;
    expect(row.sent_at).toBeNull();
  });
});

describe("email templates", () => {
  const kinds: NotificationKind[] = ["merchant_application_received", "admin_new_application", "merchant_approved", "merchant_rejected", "deal_submitted_admin", "deal_approved", "deal_rejected"];
  it.each(kinds)("renders %s", (kind) => {
    const e = renderEmail(kind, { businessName: "Red Canyon", dealTitle: "Ride", reason: "Needs photos", url: "https://example.com/x" });
    expect(e.subject.length).toBeGreaterThan(5);
    expect(e.text.length).toBeGreaterThan(20);
    expect(e.text).not.toContain("undefined");
  });
});
