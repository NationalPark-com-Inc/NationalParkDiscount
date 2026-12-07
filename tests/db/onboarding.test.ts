import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, startTestDb, type TestDb } from "./harness";
import { onSignIn, type Actor } from "@/lib/auth/access";
import { refreshPayoutStatus, startOnboarding, merchantForAccount } from "@/lib/payments/onboarding";
import { fakeConnect } from "../fakes/connect";

let db: TestDb;
let owner: Actor;
let staff: Actor;
let merchantId: string;
const base = "https://www.nationalparkdiscounts.com";

beforeAll(async () => {
  db = await startTestDb({ seed: true });
  [{ id: merchantId }] = await db.sql`select id from merchant where slug = 'moose-flats-bakery'`;
  await db.sql`insert into merchant_invite (merchant_id, email, role) values (${merchantId}, 'own@moose.example', 'owner'), (${merchantId}, 'staff@moose.example', 'staff')`;
  await db.sql`update merchant set email = 'own@moose.example' where id = ${merchantId}`;
  owner = await onSignIn(db.sql, { id: await createUser(db.sql, "own@moose.example"), email: "own@moose.example" }, []);
  staff = await onSignIn(db.sql, { id: await createUser(db.sql, "staff@moose.example"), email: "staff@moose.example" }, []);
});
afterAll(async () => { await db?.stop(); });

describe("payouts onboarding", () => {
  it("only lets an owner (or admin) start it", async () => {
    const { provider } = fakeConnect();
    await expect(startOnboarding(db.sql, provider, staff, merchantId, base)).rejects.toThrow(/access/);
  });
  it("creates one Stripe account even when started twice at once, and returns an onboarding link", async () => {
    const fake = fakeConnect();
    const [a, b] = await Promise.all([
      startOnboarding(db.sql, fake.provider, owner, merchantId, base),
      startOnboarding(db.sql, fake.provider, owner, merchantId, base),
    ]);
    expect(fake.calls.filter((c) => c.startsWith("create:"))).toHaveLength(1);
    expect(a).toContain("https://connect.stripe.test/onboard/acct_fake_1");
    expect(b).toContain("acct_fake_1");
    expect(a).toContain(encodeURIComponent(`${base}/business/payouts/return/`));
    const [m] = await db.sql`select stripe_account_id, payout_status from merchant where id = ${merchantId}`;
    expect(m).toEqual({ stripe_account_id: "acct_fake_1", payout_status: "pending" });
  });
  it("reuses the existing account on later starts", async () => {
    const fake = fakeConnect();
    await startOnboarding(db.sql, fake.provider, owner, merchantId, base);
    expect(fake.calls.some((c) => c.startsWith("create:"))).toBe(false);
  });
  it("tracks Stripe's status and audits each change once", async () => {
    const fake = fakeConnect();
    fake.accounts.set("acct_fake_1", "active");
    expect(await refreshPayoutStatus(db.sql, fake.provider, merchantId)).toBe("active");
    expect(await refreshPayoutStatus(db.sql, fake.provider, merchantId)).toBe("active");
    const [{ n }] = await db.sql`select count(*)::int as n from audit_event where entity_id = ${merchantId} and action = 'merchant.payout_status'`;
    expect(n).toBe(1);
    fake.accounts.set("acct_fake_1", "restricted");
    expect(await refreshPayoutStatus(db.sql, fake.provider, merchantId)).toBe("restricted");
  });
  it("finds the business for a Stripe account, ignoring unknown ones", async () => {
    expect(await merchantForAccount(db.sql, "acct_fake_1")).toBe(merchantId);
    expect(await merchantForAccount(db.sql, "acct_unknown")).toBeNull();
  });
});
