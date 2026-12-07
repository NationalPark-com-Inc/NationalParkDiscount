import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, startTestDb, type TestDb } from "./harness";
import { onSignIn, type Actor } from "@/lib/auth/access";
import { createDraft, getDealForEdit, listMerchantDeals, pauseDeal, resumeDeal, submitDeal, updateDeal } from "@/lib/deals/drafts";
import type { DealInput } from "@/lib/deals/form";

let db: TestDb;
let owner: Actor;      // Red Canyon Trail Rides
let otherOwner: Actor; // Hebgen Grill
let redCanyon: string;
let hebgen: string;

const input: DealInput = {
  title: "Sunset Trail Ride above Cody", summary: "A two-hour evening ride with views of the Shoshone valley.",
  category: "things-to-do", towns: ["cody-wy"],
  description: "Ride out as the light goes gold over the Absarokas. Wranglers match every rider to a horse.",
  included: ["Guided ride", "Helmet"], notIncluded: ["Gratuity"], duration: "2 hours", goodFor: "Ages 10+", practicalInfo: null,
  restrictions: ["Weight limit 240 lb"], cancellation: "Reschedule 24 hours ahead.", redemption: "Show your voucher at check-in.",
  scheduling: true, schedulingInstructions: "Call to book.", saleStart: "2027-03-01", saleEnd: "2027-09-15",
  validFrom: "2027-05-15", validUntil: "2027-10-15", blackout: null, maxPerOrder: 6, photo: "home-teton-trail", rightsConfirmed: true,
  options: [{ id: null, label: "Sunset ride", regularCents: 11000, dealCents: 8500, cap: 30 }],
};

beforeAll(async () => {
  db = await startTestDb({ seed: true });
  [{ id: redCanyon }] = await db.sql`select id from merchant where slug = 'red-canyon-trail-rides'`;
  [{ id: hebgen }] = await db.sql`select id from merchant where slug = 'hebgen-grill'`;
  await db.sql`insert into merchant_invite (merchant_id, email, role) values (${redCanyon}, 'owner@red.example', 'owner'), (${hebgen}, 'owner@hebgen.example', 'owner')`;
  owner = await onSignIn(db.sql, { id: await createUser(db.sql, "owner@red.example"), email: "owner@red.example" }, []);
  otherOwner = await onSignIn(db.sql, { id: await createUser(db.sql, "owner@hebgen.example"), email: "owner@hebgen.example" }, []);
});
afterAll(async () => { await db?.stop(); });

describe("drafts", () => {
  it("creates a draft with towns, parks, location, photo and options", async () => {
    const id = await createDraft(db.sql, owner, redCanyon, input);
    const [d] = await db.sql`select status, slug, is_sample, merchant_id, sale_starts_at, valid_until::text from deal where id = ${id}`;
    expect(d).toMatchObject({ status: "draft", slug: "sunset-trail-ride-above-cody", is_sample: false, merchant_id: redCanyon, valid_until: "2027-10-15" });
    const parks = await db.sql`select p.slug from deal_park dp join park p on p.id = dp.park_id where dp.deal_id = ${id}`;
    expect(parks.map((p) => p.slug)).toEqual(["yellowstone"]);
    const [{ n: locs }] = await db.sql`select count(*)::int as n from deal_location where deal_id = ${id}`;
    expect(locs).toBe(1);
    const opts = await db.sql`select label, regular_price_cents, deal_price_cents, inventory_cap from deal_option where deal_id = ${id}`;
    expect(opts).toEqual([{ label: "Sunset ride", regular_price_cents: 11000, deal_price_cents: 8500, inventory_cap: 30 }]);
    const [img] = await db.sql`select photo, credit from deal_image where deal_id = ${id}`;
    expect(img.photo).toBe("home-teton-trail");
    expect(img.credit).toContain("NPS");
  });
  it("won't let another business create or edit deals here", async () => {
    await expect(createDraft(db.sql, otherOwner, redCanyon, input)).rejects.toThrow(/access/);
    const id = await createDraft(db.sql, owner, redCanyon, { ...input, title: "Private Draft Ride Above Cody" });
    await expect(updateDeal(db.sql, otherOwner, id, { ...input, title: "Hacked title for this deal" })).rejects.toThrow(/access/);
    const [d] = await db.sql`select title from deal where id = ${id}`;
    expect(d.title).toBe("Private Draft Ride Above Cody");
  });
  it("updates a draft in place, replacing its options", async () => {
    const id = await createDraft(db.sql, owner, redCanyon, { ...input, title: "Editable Ride Above Cody Town" });
    const r = await updateDeal(db.sql, owner, id, { ...input, title: "Edited Ride Above Cody Town", options: [
      { id: null, label: "Short ride", regularCents: 6000, dealCents: 4500, cap: null },
      { id: null, label: "Long ride", regularCents: 15000, dealCents: 11000, cap: null },
    ] });
    expect(r).toBe("updated");
    const opts = await db.sql`select label from deal_option where deal_id = ${id} order by sort_order`;
    expect(opts.map((o) => o.label)).toEqual(["Short ride", "Long ride"]);
  });
  it("turns an edit to a live deal into a pending revision and leaves the live deal alone", async () => {
    const [live] = await db.sql`select id, title from deal where slug = 'guided-horseback-riding-cody'`;
    await db.sql`update deal_option set sold_count = 3 where deal_id = ${live.id} and label = '1-hour ride'`;
    const r = await updateDeal(db.sql, owner, live.id, { ...input, title: "Changed live title for horseback" });
    expect(r).toBe("revision");
    const [d] = await db.sql`select title, status from deal where id = ${live.id}`;
    expect(d).toEqual({ title: live.title, status: "active" });
    const [rev] = await db.sql`select status, proposed from deal_revision where deal_id = ${live.id}`;
    expect(rev.status).toBe("pending");
    expect(rev.proposed.title).toBe("Changed live title for horseback");
  });
  it("submits a draft for review and tells the admins", async () => {
    const id = await createDraft(db.sql, owner, redCanyon, { ...input, title: "Submitted Ride Above Cody" });
    await submitDeal(db.sql, owner, id, ["ops@example.com"]);
    const [d] = await db.sql`select status, submitted_at from deal where id = ${id}`;
    expect(d.status).toBe("pending_approval");
    expect(d.submitted_at).toBeInstanceOf(Date);
    const [n] = await db.sql`select recipient from notification where kind = 'deal_submitted_admin' and payload->>'dealId' = ${id}`;
    expect(n.recipient).toBe("ops@example.com");
    await expect(submitDeal(db.sql, owner, id, [])).rejects.toThrow(/already/i);
  });
  it("pauses and resumes a live deal", async () => {
    const [live] = await db.sql`select id from deal where slug = 'guided-horseback-riding-cody'`;
    await pauseDeal(db.sql, owner, live.id);
    expect((await db.sql`select status from deal where id = ${live.id}`)[0].status).toBe("paused");
    await resumeDeal(db.sql, owner, live.id);
    expect((await db.sql`select status from deal where id = ${live.id}`)[0].status).toBe("active");
    const [draft] = await db.sql`select id from deal where status = 'draft' and merchant_id = ${redCanyon} limit 1`;
    await expect(resumeDeal(db.sql, owner, draft.id)).rejects.toThrow();
  });
});

describe("reading deals back", () => {
  it("loads a draft into the form shape, and refuses other businesses", async () => {
    const id = await createDraft(db.sql, owner, redCanyon, { ...input, title: "Round Trip Ride Above Cody" });
    const d = await getDealForEdit(db.sql, owner, id);
    expect(d?.input).toEqual({ ...input, title: "Round Trip Ride Above Cody", options: [{ ...input.options[0], id: expect.any(String) }] });
    expect(d?.status).toBe("draft");
    await expect(getDealForEdit(db.sql, otherOwner, id)).rejects.toThrow(/access/);
  });
  it("lists only this business's deals with status and units sold", async () => {
    const rows = await listMerchantDeals(db.sql, owner, redCanyon);
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.find((r) => r.slug === "guided-horseback-riding-cody")?.sold).toBe(3);
    await expect(listMerchantDeals(db.sql, otherOwner, redCanyon)).rejects.toThrow(/access/);
  });
});
