import { listMerchantsByStatus } from "@/lib/admin/merchants";
import { listDealsForReview } from "@/lib/admin/deals";
import { recentAudit } from "@/lib/admin/audit-log";
import { getSql } from "@/lib/db";

const when = (d: Date) => d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Denver" });

export default async function AdminHome() {
  const sql = getSql();
  const [applied, deals, log] = await Promise.all([listMerchantsByStatus(sql, "applied"), listDealsForReview(sql), recentAudit(sql, 25)]);
  return (
    <>
      <h1>Review queue</h1>
      <section className="section">
        <h2>Business applications ({applied.length})</h2>
        {applied.length === 0 ? <p className="meta">Nothing waiting.</p> : (
          <table className="admin-table">
            <thead><tr><th>Business</th><th>Contact</th><th>Applied</th></tr></thead>
            <tbody>
              {applied.map((m) => (
                <tr key={m.id}>
                  <td><a href={`/admin/merchants/${m.id}/`}>{m.name}</a></td>
                  <td>{m.email}</td>
                  <td>{when(m.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="section">
        <h2>Deals and changes to review ({deals.length})</h2>
        {deals.length === 0 ? <p className="meta">Nothing waiting.</p> : (
          <table className="admin-table">
            <thead><tr><th>Deal</th><th>Business</th><th>Type</th><th>Submitted</th></tr></thead>
            <tbody>
              {deals.map((d) => (
                <tr key={`${d.kind}-${d.id}`}>
                  <td><a href={`/admin/deals/${d.dealId}/`}>{d.title}</a></td>
                  <td>{d.merchantName}</td>
                  <td>{d.kind === "deal" ? "New deal" : "Change to live deal"}</td>
                  <td>{when(d.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="section">
        <h2>Recent activity</h2>
        <table className="admin-table">
          <thead><tr><th>When</th><th>What</th><th>Who</th></tr></thead>
          <tbody>
            {log.map((a) => (
              <tr key={a.id}><td>{when(a.createdAt)}</td><td>{a.action}</td><td>{a.actorEmail ?? "System or applicant"}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
