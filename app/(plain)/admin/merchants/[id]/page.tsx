import { notFound } from "next/navigation";
import DecisionForm from "@/components/admin/DecisionForm";
import { recentAudit } from "@/lib/admin/audit-log";
import { getMerchantForAdmin } from "@/lib/admin/merchants";
import { getSql } from "@/lib/db";
import { merchantDecision } from "./actions";

const LABELS: Record<string, string> = {
  contactName: "Contact", email: "Email", phone: "Phone", website: "Website", town: "Town", categories: "Categories",
  description: "Description", address1: "Address", city: "City", state: "State", postal: "ZIP",
  guidedInPark: "Operates inside a park", cuaNumber: "NPS authorization", appliedAt: "Applied",
};

export default async function AdminMerchant({ params }: { params: Promise<{ id: string }> }) {
  const sql = getSql();
  const { id } = await params;
  const m = await getMerchantForAdmin(sql, id);
  if (!m) notFound();
  const log = await recentAudit(sql, 20, m.id);
  const app = m.application ?? {};
  const choices =
    m.status === "applied" ? [{ value: "approve", label: "Approve" }, { value: "reject", label: "Reject", needsReason: true, danger: true }]
    : m.status === "approved" ? [{ value: "suspend", label: "Suspend", needsReason: true, danger: true }]
    : [{ value: "approve", label: "Reinstate" }];
  return (
    <>
      <p className="eyebrow">Business · {m.status}{m.isSample ? " · sample" : ""}</p>
      <h1>{m.name}</h1>
      <p className="meta">Payouts: {m.payoutStatus.replace("_", " ")}{m.rejectedReason ? ` · Last reason: ${m.rejectedReason}` : ""}</p>
      <div className="split section">
        <dl className="facts" style={{ gridTemplateColumns: "1fr" }}>
          {Object.entries(LABELS).filter(([k]) => app[k] != null && app[k] !== "").map(([k, label]) => (
            <div key={k}><dt>{label}</dt><dd>{Array.isArray(app[k]) ? (app[k] as string[]).join(", ") : String(app[k])}</dd></div>
          ))}
        </dl>
        <div>
          <h2 style={{ fontSize: "var(--s1)" }}>Decision</h2>
          <DecisionForm action={merchantDecision} id={m.id} choices={choices} />
          <h2 style={{ fontSize: "var(--s1)", marginTop: "2.5rem" }}>History</h2>
          <ul className="meta">{log.map((a) => <li key={a.id}>{a.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {a.action} · {a.actorEmail ?? "applicant"}</li>)}</ul>
        </div>
      </div>
    </>
  );
}
