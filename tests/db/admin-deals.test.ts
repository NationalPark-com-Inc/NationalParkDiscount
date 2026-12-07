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
