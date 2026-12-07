import type postgres from "postgres";

export type ReviewItem = { kind: "deal" | "revision"; id: string; dealId: string; title: string; merchantName: string; submittedAt: Date };

/** New deals awaiting approval and proposed changes to live deals, oldest first. */
export async function listDealsForReview(sql: postgres.Sql): Promise<ReviewItem[]> {
  const rows = await sql`
    select 'deal' as kind, d.id, d.id as deal_id, d.title, m.name as merchant_name, coalesce(d.submitted_at, d.updated_at) as submitted_at
    from deal d join merchant m on m.id = d.merchant_id where d.status = 'pending_approval'
    union all
    select 'revision', r.id, d.id, d.title, m.name, r.submitted_at
    from deal_revision r join deal d on d.id = r.deal_id join merchant m on m.id = d.merchant_id where r.status = 'pending'
    order by submitted_at`;
  return rows.map((r) => ({ kind: r.kind, id: r.id, dealId: r.deal_id, title: r.title, merchantName: r.merchant_name, submittedAt: r.submitted_at }));
}
