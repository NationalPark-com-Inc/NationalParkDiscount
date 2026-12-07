import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startTestDb, type TestDb } from "./harness";
import { listDealsForReview } from "@/lib/admin/deals";

let db: TestDb;
beforeAll(async () => { db = await startTestDb({ seed: true }); });
afterAll(async () => { await db?.stop(); });

describe("review queue", () => {
  it("lists deals waiting for approval and pending changes, oldest first", async () => {
    await db.sql`update deal set status = 'pending_approval', submitted_at = now() - interval '1 hour' where slug = 'moose-flats-bakery-credit'`;
    const [d] = await db.sql`select id from deal where slug = 'hebgen-grill-dining-credit'`;
    await db.sql`insert into deal_revision (deal_id, proposed, submitted_at) values (${d.id}, '{"title":"New title"}', now())`;
    const q = await listDealsForReview(db.sql);
    expect(q.map((x) => [x.kind, x.title])).toEqual([
      ["deal", "Coffee, Pastries and Trail Lunches at Moose Flats Bakery"],
      ["revision", "Dinner Credit at Hebgen Grill in West Yellowstone"],
    ]);
  });
});

import { createUser } from "./harness";
import { onSignIn, type Actor } from "@/lib/auth/access";
import { applyAsMerchant } from "@/lib/merchants/apply";
import { approveMerchant } from "@/lib/admin/merchants";
import { createDraft, getDealForEdit, submitDeal, updateDeal } from "@/lib/deals/drafts";
import { approveDeal, approveRevision, rejectDeal, rejectRevision } from "@/lib/admin/deals";
import type { DealInput } from "@/lib/deals/form";

const dealInput: DealInput = {
  title: "Snake River Scenic Float Trip", summary: "A calm two-hour float below the Tetons with a guide.",
  category: "things-to-do", towns: ["jackson-wy"],
  description: "Drift past cottonwoods and osprey nests on a flat stretch of the Snake River with the Tetons behind you.",
  included: ["Guided float", "Life jacket"], notIncluded: [], duration: "2 hours", goodFor: null, practicalInfo: null,
  restrictions: [], cancellation: "Reschedule 24 hours ahead.", redemption: "Show your voucher at the boathouse.",
  scheduling: false, schedulingInstructions: null, saleStart: "2026-12-01", saleEnd: "2027-09-15",
  validFrom: "2027-05-15", validUntil: "2027-10-15", blackout: null, maxPerOrder: 6, photo: "grand-teton", rightsConfirmed: true,
  options: [{ id: null, label: "Adult", regularCents: 9000, dealCents: 7000, cap: null }],
};

describe("deal review", () => {
  let admin: Actor;
  let owner: Actor;
  let merchantId: string;
  const app = {
    businessName: "Snake River Floats", contactName: "Lee", email: "lee@floats.example", phone: "(307) 555-0177", website: "",
    town: "jackson-wy", categories: ["things-to-do"], description: "Scenic and whitewater floats on the Snake River.",
    address1: "3 Example Way", city: "Jackson", state: "WY", postal: "83001", guidedInPark: false, cuaNumber: "", agree: true,
  };
  beforeAll(async () => {
    admin = await onSignIn(db.sql, { id: await createUser(db.sql, "boss@example.com"), email: "boss@example.com" }, ["boss@example.com"]);
    const r = await applyAsMerchant(db.sql, app, "float-key", []);
    if (!r.ok) throw new Error("apply");
    merchantId = r.merchantId;
    owner = await onSignIn(db.sql, { id: await createUser(db.sql, "lee@floats.example"), email: "lee@floats.example" }, []);
  });

  async function submitted(title: string) {
    const id = await createDraft(db.sql, owner, merchantId, { ...dealInput, title });
    await submitDeal(db.sql, owner, id, []);
    return id;
  }

  it("won't approve until the business is approved and payouts are ready", async () => {
    const id = await submitted("Float Waiting On Approvals");
    await expect(approveDeal(db.sql, admin, id)).rejects.toThrow(/business/i);
    await approveMerchant(db.sql, admin, merchantId);
    await expect(approveDeal(db.sql, admin, id)).rejects.toThrow(/payouts/i);
  });
  it("refuses non-admins", async () => {
    const id = await submitted("Float Not For Owners");
    await expect(approveDeal(db.sql, owner, id)).rejects.toThrow(/access/);
  });
  it("approves once, putting the deal on sale with an audit entry and email", async () => {
    await db.sql`update merchant set payout_status = 'active' where id = ${merchantId}`;
    const id = await submitted("Float Approved For Sale");
    await approveDeal(db.sql, admin, id);
    const [d] = await db.sql`select status, approved_at, reviewed_by from deal where id = ${id}`;
    expect(d).toMatchObject({ status: "active", reviewed_by: admin.userId });
    expect(d.approved_at).toBeInstanceOf(Date);
    await expect(approveDeal(db.sql, admin, id)).rejects.toThrow(/waiting/i);
    const [{ n }] = await db.sql`select count(*)::int as n from audit_event where entity_id = ${id} and action = 'deal.approve'`;
    expect(n).toBe(1);
    const [mail] = await db.sql`select recipient from notification where kind = 'deal_approved' and payload->>'dealId' = ${id}`;
    expect(mail.recipient).toBe("lee@floats.example");
  });
  it("sends a deal back with a reason", async () => {
    const id = await submitted("Float Needing Better Photos");
    await expect(rejectDeal(db.sql, admin, id, "")).rejects.toThrow(/reason/i);
    await rejectDeal(db.sql, admin, id, "Please use a photo of your boats.");
    const [d] = await db.sql`select status, rejected_reason from deal where id = ${id}`;
    expect(d).toEqual({ status: "draft", rejected_reason: "Please use a photo of your boats." });
  });
  it("applies an approved change: new text and a new option, keeping the URL", async () => {
    const id = await submitted("Float With Later Changes");
    await approveDeal(db.sql, admin, id);
    const before = await getDealForEdit(db.sql, owner, id);
    await updateDeal(db.sql, owner, id, { ...before!.input, title: "Float With Approved Changes", options: [
      ...before!.input.options, { id: null, label: "Child", regularCents: 6000, dealCents: 4500, cap: null },
    ] });
    const [rev] = await db.sql`select id from deal_revision where deal_id = ${id} and status = 'pending'`;
    await approveRevision(db.sql, admin, rev.id);
    const [d] = await db.sql`select title, slug, status from deal where id = ${id}`;
    expect(d).toEqual({ title: "Float With Approved Changes", slug: "float-with-later-changes", status: "active" });
    const opts = await db.sql`select label from deal_option where deal_id = ${id} and active order by sort_order`;
    expect(opts.map((o) => o.label)).toEqual(["Adult", "Child"]);
  });
  it("refuses a price change on an option that has sold, and can reject a change", async () => {
    const id = await submitted("Float With Sold Option");
    await approveDeal(db.sql, admin, id);
    await db.sql`update deal_option set sold_count = 2 where deal_id = ${id}`;
    const before = await getDealForEdit(db.sql, owner, id);
    await updateDeal(db.sql, owner, id, { ...before!.input, options: [{ ...before!.input.options[0], dealCents: 6000 }] });
    const [rev] = await db.sql`select id from deal_revision where deal_id = ${id} and status = 'pending'`;
    await expect(approveRevision(db.sql, admin, rev.id)).rejects.toThrow(/sold/i);
    const [o] = await db.sql`select deal_price_cents from deal_option where deal_id = ${id}`;
    expect(o.deal_price_cents).toBe(7000);
    await rejectRevision(db.sql, admin, rev.id, "Add a new option instead of changing a sold price.");
    const [r2] = await db.sql`select status, note from deal_revision where id = ${rev.id}`;
    expect(r2).toEqual({ status: "rejected", note: "Add a new option instead of changing a sold price." });
  });
});
