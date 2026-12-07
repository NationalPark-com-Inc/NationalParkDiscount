import type { DealInput } from "@/lib/deals/form";
import { formatCents, savings } from "@/lib/money";
import { formatDay } from "@/lib/format";

/** Everything a reviewer needs to check, laid out like the Deal Sheet the business agrees to. */
export default function DealSheet({ d, commissionBps = 1500 }: { d: DealInput; commissionBps?: number }) {
  return (
    <div className="deal-sheet">
      <p className="dek" style={{ fontSize: "var(--s0)" }}>{d.summary}</p>
      <p>{d.description}</p>
      <table className="admin-table">
        <thead><tr><th>Option</th><th>Regular</th><th>Deal</th><th>Saving</th><th>Limit</th><th>Our {commissionBps / 100}%</th></tr></thead>
        <tbody>
          {d.options.map((o, n) => (
            <tr key={o.id ?? n}>
              <td>{o.label}</td><td>{formatCents(o.regularCents)}</td><td>{formatCents(o.dealCents)}</td>
              <td>{savings(o.regularCents, o.dealCents).percent}%</td><td>{o.cap ?? "None"}</td>
              <td>{formatCents(Math.round((o.dealCents * commissionBps) / 10000))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="facts">
        <div><dt>On sale</dt><dd>{formatDay(d.saleStart)} – {formatDay(d.saleEnd)}</dd></div>
        <div><dt>Valid</dt><dd>{formatDay(d.validFrom)} – {formatDay(d.validUntil)}</dd></div>
        <div><dt>Towns</dt><dd>{d.towns.join(", ")}</dd></div>
        <div><dt>Per order</dt><dd>{d.maxPerOrder}</dd></div>
        {d.blackout && <div><dt>Blackout</dt><dd>{d.blackout}</dd></div>}
        <div><dt>Booking</dt><dd>{d.scheduling ? d.schedulingInstructions : "Not needed"}</dd></div>
      </dl>
      <h3>Included</h3><ul>{d.included.map((x) => <li key={x}>{x}</li>)}</ul>
      {d.notIncluded.length > 0 && <><h3>Not included</h3><ul>{d.notIncluded.map((x) => <li key={x}>{x}</li>)}</ul></>}
      {d.restrictions.length > 0 && <><h3>Restrictions</h3><ul>{d.restrictions.map((x) => <li key={x}>{x}</li>)}</ul></>}
      <h3>Cancellation</h3><p>{d.cancellation}</p>
      <h3>How to redeem</h3><p>{d.redemption}</p>
      <p className="meta">Photo: {d.photo} · rights confirmed: {d.rightsConfirmed ? "yes" : "no"}</p>
    </div>
  );
}
