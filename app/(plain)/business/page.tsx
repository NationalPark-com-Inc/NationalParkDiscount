import { businessContext } from "@/lib/business/context";
import { DEAL_STATUS, MERCHANT_STATUS, PAYOUT_STATUS } from "@/lib/business/labels";
import { getSql } from "@/lib/db";
import { listMerchantDeals } from "@/lib/deals/drafts";

const PAYOUT_MESSAGES: Record<string, string> = {
  returned: "Thanks. Stripe may take a few minutes to confirm your details; this page updates when they do.",
  unavailable: "Payout setup isn't switched on for this site yet.",
  "owner-only": "Only the business owner can set up payouts.",
  error: "We couldn't reach Stripe. Try again in a minute.",
  "no-business": "There's no business linked to your sign-in yet.",
};

export default async function BusinessHome({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { payouts } = await searchParams;
  const { actor, merchant } = await businessContext("/business/");
  if (!merchant) {
    return (
      <div className="prose">
        <h1>No business linked to {actor.email}</h1>
        <p>Sign in with the email address you applied with, or <a href="/for-businesses/apply/">apply to list your business</a>.</p>
        {actor.isAdmin && <p><a className="btn btn-primary" href="/admin/">Go to admin</a></p>}
        <form action="/auth/sign-out/" method="post"><button className="btn btn-outline" type="submit">Sign out</button></form>
      </div>
    );
  }
  const deals = await listMerchantDeals(getSql(), actor, merchant.id);
  return (
    <>
      <p className="eyebrow">Your business</p>
      <h1>{merchant.name}</h1>
      <p className="meta">{MERCHANT_STATUS[merchant.status]}{actor.isAdmin ? " · You are an admin" : ""}</p>
      {payouts && PAYOUT_MESSAGES[payouts] && <p className="notice" role="status">{PAYOUT_MESSAGES[payouts]}</p>}

      <div className="split section">
        <section className="notice" aria-labelledby="payouts">
          <strong id="payouts">Payouts: {PAYOUT_STATUS[merchant.payoutStatus]}</strong>
          {merchant.payoutStatus === "active"
            ? <span>Redeemed vouchers are paid weekly to your bank through Stripe.</span>
            : <span>Connect your bank through Stripe so we can pay you. It takes about five minutes; we never see your bank details.</span>}
          {merchant.payoutStatus !== "active" && (
            <form action="/business/payouts/start/" method="post" style={{ marginTop: "0.8rem" }}>
              <button className="btn btn-primary" type="submit">{merchant.payoutStatus === "not_started" ? "Set up payouts" : "Continue with Stripe"}</button>
            </form>
          )}
        </section>
        <section aria-labelledby="next">
          <h2 id="next" style={{ fontSize: "var(--s1)" }}>Next steps</h2>
          <ol className="meta">
            <li>Draft a deal with real regular prices.</li>
            <li>Submit it for review.</li>
            <li>Once your business is approved and payouts are ready, we put it on sale.</li>
          </ol>
        </section>
      </div>

      <section className="section" aria-labelledby="deals">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "1rem", flexWrap: "wrap" }}>
          <h2 id="deals">Deals</h2>
          {merchant.status !== "suspended" && <a className="btn btn-primary" href="/business/deals/new/">New deal</a>}
        </div>
        {deals.length === 0 ? <p className="meta">No deals yet.</p> : (
          <table className="admin-table">
            <thead><tr><th>Deal</th><th>Status</th><th>Sold</th></tr></thead>
            <tbody>
              {deals.map((d) => (
                <tr key={d.id}>
                  <td><a href={`/business/deals/${d.id}/`}>{d.title}</a>{d.isSample ? " (sample)" : ""}</td>
                  <td>
                    <span className="status-pill">{DEAL_STATUS[d.status] ?? d.status}</span>
                    {d.hasPendingChange && <span className="meta"> · change waiting for review</span>}
                    {d.rejectedReason && d.status === "draft" && <span className="meta"> · changes needed</span>}
                  </td>
                  <td>{d.sold}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <form action="/auth/sign-out/" method="post" style={{ marginTop: "3rem" }}><button className="btn btn-outline" type="submit">Sign out</button></form>
    </>
  );
}
