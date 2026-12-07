import { notFound } from "next/navigation";
import DecisionForm from "@/components/admin/DecisionForm";
import DealForm from "@/components/business/DealForm";
import { Forbidden } from "@/lib/auth/access";
import { requireActor } from "@/lib/auth/current";
import { dealFormOptions } from "@/lib/business/form-options";
import { DEAL_STATUS } from "@/lib/business/labels";
import { getSql } from "@/lib/db";
import { getDealForEdit } from "@/lib/deals/drafts";
import { dealCommand, saveDeal } from "../../actions";

const SAVED: Record<string, string> = {
  created: "Draft saved.", updated: "Changes saved.", revision: "Change sent for review. The live deal stays as it is until we approve it.",
};

export default async function EditDeal({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const actor = await requireActor(`/business/deals/${id}/`);
  let deal;
  try { deal = await getDealForEdit(getSql(), actor, id); } catch (e) { if (e instanceof Forbidden) notFound(); throw e; }
  if (!deal) notFound();
  const opts = await dealFormOptions();
  const live = ["active", "paused", "expired"].includes(deal.status);
  const commands =
    deal.status === "draft" ? [{ value: "submit", label: "Submit for review" }]
    : deal.status === "active" ? [{ value: "pause", label: "Pause sales", danger: true }]
    : deal.status === "paused" ? [{ value: "resume", label: "Resume sales" }]
    : [];
  return (
    <>
      <nav className="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="/business/">Your business</a></li><li><span>{deal.input.title}</span></li></ol></nav>
      <p className="eyebrow">{DEAL_STATUS[deal.status] ?? deal.status}</p>
      <h1>{deal.input.title}</h1>
      {saved && SAVED[saved] && <p className="notice" role="status"><strong>{SAVED[saved]}</strong></p>}
      {deal.rejectedReason && deal.status === "draft" && <p className="notice alert"><strong>Changes needed</strong>{deal.rejectedReason}</p>}
      {deal.pendingChange && <p className="notice"><strong>A change is waiting for review.</strong>Saving again replaces it.</p>}
      {live && <p className="meta"><a href={`/deals/${deal.slug}/`}>View the live page</a></p>}
      {commands.length > 0 && <div className="section" style={{ paddingTop: "1.5rem" }}><DecisionForm action={dealCommand} id={deal.id} choices={commands} /></div>}
      <div className="section">
        <DealForm action={saveDeal} merchantId={deal.merchantId} dealId={deal.id} initial={deal.input} liveNotice={live} {...opts} />
      </div>
    </>
  );
}
