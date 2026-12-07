import { notFound } from "next/navigation";
import DecisionForm from "@/components/admin/DecisionForm";
import DealSheet from "@/components/admin/DealSheet";
import { requireActor } from "@/lib/auth/current";
import { DEAL_STATUS, PAYOUT_STATUS } from "@/lib/business/labels";
import { getSql } from "@/lib/db";
import { getDealForEdit } from "@/lib/deals/drafts";
import type { DealInput } from "@/lib/deals/form";
import { dealDecision, revisionDecision } from "./actions";

export default async function AdminDeal({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sql = getSql();
  const actor = await requireActor(`/admin/deals/${id}/`);
  const deal = await getDealForEdit(sql, actor, id);
  if (!deal) notFound();
  const [m] = await sql`select id, name, status, payout_status from merchant where id = ${deal.merchantId}`;
  const [rev] = await sql`select id, proposed, submitted_at from deal_revision where deal_id = ${id} and status = 'pending' order by submitted_at desc limit 1`;
  return (
    <>
      <p className="eyebrow">{DEAL_STATUS[deal.status]} · <a href={`/admin/merchants/${m.id}/`}>{m.name}</a> ({m.status}, payouts {PAYOUT_STATUS[m.payout_status].toLowerCase()})</p>
      <h1>{deal.input.title}</h1>
      {deal.status === "pending_approval" && (
        <section className="section" style={{ paddingTop: "1rem" }}>
          <DecisionForm action={dealDecision} id={deal.id} reasonLabel="What should the business change? (sent to them)"
            choices={[{ value: "approve", label: "Approve and put on sale" }, { value: "reject", label: "Send back", needsReason: true, danger: true }]} />
        </section>
      )}
      {rev && (
        <section className="section" aria-labelledby="change">
          <h2 id="change">Proposed change</h2>
          <p className="meta">Submitted {new Date(rev.submitted_at).toLocaleString("en-US", { timeZone: "America/Denver" })}. The live deal is shown below it.</p>
          <DealSheet d={rev.proposed as DealInput} />
          <DecisionForm action={revisionDecision} id={rev.id} reasonLabel="Why not? (for the record)"
            choices={[{ value: "approve", label: "Apply change" }, { value: "reject", label: "Reject change", needsReason: true, danger: true }]} />
        </section>
      )}
      <section className="section" aria-labelledby="current">
        <h2 id="current">{rev ? "Live deal" : "Deal sheet"}</h2>
        <DealSheet d={deal.input} />
        {["active", "paused", "expired"].includes(deal.status) && <p><a href={`/deals/${deal.slug}/`}>Open the public page</a></p>}
      </section>
    </>
  );
}
