"use client";

import { useState } from "react";

export type Offer = {
  id: string;
  title: string;
  from: string;
  to: string;
  status: "live" | "review" | "paused" | "expired";
  featured?: string;
  views: number;
  saves: number;
  redeemed: number;
};

const LABEL: Record<Offer["status"], string> = { live: "Live", review: "In review", paused: "Paused", expired: "Expired" };

export default function BusinessOffers({ initial }: { initial: Offer[] }) {
  const [offers, setOffers] = useState(initial);
  // TODO(supabase): persist pause/resume to deals.status.
  const toggle = (id: string) =>
    setOffers((list) => list.map((o) => (o.id === id ? { ...o, status: o.status === "live" ? "paused" : "live" } : o)));

  return (
    <div className="table-wrap">
      <table className="offers">
        <thead>
          <tr>
            <th>Offer</th>
            <th>Dates</th>
            <th>Status</th>
            <th style={{ textAlign: "right" }}>Views</th>
            <th style={{ textAlign: "right" }}>Saves</th>
            <th style={{ textAlign: "right" }}>Redeemed</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {offers.map((o) => (
            <tr key={o.id}>
              <td>
                <strong>{o.title}</strong>
                {o.featured && <div><span className="feat-flag">{o.featured}</span></div>}
              </td>
              <td>{o.from} to {o.to}</td>
              <td><span className={`pill ${o.status}`}>{LABEL[o.status]}</span></td>
              <td className="num">{o.views}</td>
              <td className="num">{o.saves}</td>
              <td className="num">{o.redeemed}</td>
              <td>
                {o.status === "live" || o.status === "paused" ? (
                  <button type="button" className="link-btn" onClick={() => toggle(o.id)}>
                    {o.status === "live" ? "Pause" : "Resume"}
                  </button>
                ) : (
                  <span style={{ color: "var(--muted)" }}>—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
