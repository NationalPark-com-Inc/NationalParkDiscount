"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { COUPON_MS, confirmRedemption, formatDate, getRedemption, hasEverRedeemed, redeem, type Redemption } from "@/lib/pass-client";
import { usePass } from "./usePass";

type Props = { dealId: string; title: string; business: string; terms: string };

export default function RedeemPanel({ dealId, business }: Props) {
  const { pass, ready } = usePass();
  const [r, setR] = useState<Redemption | null>(null);
  const [used, setUsed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setR(getRedemption(dealId));
    setUsed(hasEverRedeemed(dealId));
  }, [dealId]);

  useEffect(() => {
    if (!r) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [r]);

  if (!ready) return <aside className="panel" aria-busy="true" />;

  if (!pass) {
    return (
      <aside className="panel">
        <h2 style={{ fontSize: 20 }}>Unlock this deal</h2>
        <p style={{ margin: 0 }}>A traveler pass unlocks every deal in every gateway town. Plans start at $15.</p>
        <Link className="btn sulfur" href="/pass">Get a pass</Link>
      </aside>
    );
  }

  if (r) {
    const left = Math.max(0, COUPON_MS - (now - r.at));
    const h = Math.floor(left / 36e5);
    const m = Math.floor((left % 36e5) / 6e4);
    return (
      <aside className="panel" style={{ textAlign: "center" }}>
        <div className="ring" style={{ ["--pct" as string]: `${((left / COUPON_MS) * 100).toFixed(1)}%` }}>
          <div>
            <small>Redemption ID</small>
            <div className="rid">{r.rid}</div>
          </div>
        </div>
        <div className="live">
          <div className="who">{pass.name} · {pass.plan}</div>
          <div className="clock">
            {new Date(now).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}
          </div>
          <div className="exp">Coupon expires in {h} h {m} min · moving colors mean this is live</div>
        </div>
        <small>Show this screen at {business}.</small>
        <div className="staff">
          {r.confirmedAt ? (
            <span className="confirmed">
              ✓ Used at {new Date(r.confirmedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Thank you!
            </span>
          ) : (
            <>
              <small>For staff: tap once when you apply the discount.</small>
              <button className="btn ghost" type="button" onClick={() => setR(confirmRedemption(dealId))}>
                Mark as used
              </button>
            </>
          )}
        </div>
      </aside>
    );
  }

  if (used) {
    return (
      <aside className="panel">
        <h2 style={{ fontSize: 20 }}>Already used</h2>
        <p style={{ margin: 0 }}>You redeemed this deal with your current pass. Each pass can use a deal once.</p>
      </aside>
    );
  }

  return (
    <aside className="panel">
      <div className="eyebrow">Pass active until {formatDate(pass.until)}</div>
      {confirming ? (
        <>
          <h2 style={{ fontSize: 20 }}>Ready to use it?</h2>
          <p style={{ margin: 0 }}>
            Once you tap Redeem now, the coupon is good for <strong>24 hours</strong>. Each pass can redeem this deal once.
          </p>
          <div className="btn-row">
            <button className="btn sulfur" type="button" onClick={() => setR(redeem(dealId))}>Redeem now</button>
            <button className="btn ghost" type="button" onClick={() => setConfirming(false)}>Not yet</button>
          </div>
        </>
      ) : (
        <>
          <h2 style={{ fontSize: 20 }}>Use this deal</h2>
          <p style={{ margin: 0 }}>Tap Redeem when you are at the counter.</p>
          <button className="btn sulfur" type="button" onClick={() => setConfirming(true)}>Redeem</button>
        </>
      )}
    </aside>
  );
}
