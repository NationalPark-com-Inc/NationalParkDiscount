"use client";
import { useState } from "react";
import type { Availability, DealOption } from "@/lib/catalog/types";
import { formatCents, savings } from "@/lib/money";

type Props = {
  options: DealOption[];
  maxPerOrder: number;
  availability: Availability;
  isSample: boolean;
  scheduling: string | null;
};

const UNAVAILABLE: Record<Exclude<Availability, "available">, string> = {
  sold_out: "Sold out",
  paused: "Not on sale right now",
  ended: "This deal has ended",
  upcoming: "Not on sale yet",
};

/** Option, quantity and total. Checkout isn't live yet, so the buy button stays disabled. */
export default function PurchasePanel({ options, maxPerOrder, availability, isSample, scheduling }: Props) {
  const firstOpen = options.find((o) => !o.soldOut) ?? options[0];
  const [optionId, setOptionId] = useState(firstOpen?.id);
  const [qty, setQty] = useState(1);
  const selected = options.find((o) => o.id === optionId) ?? firstOpen;
  const open = availability === "available";
  const maxQty = Math.max(1, Math.min(maxPerOrder, selected?.remaining ?? maxPerOrder));
  const quantity = Math.min(qty, maxQty);

  const buyLabel = !open ? UNAVAILABLE[availability] : isSample ? "Sample offer — not for sale" : "Checkout opens soon";

  return (
    <form className="purchase" aria-label="Buy this deal" onSubmit={(e) => e.preventDefault()}>
      <fieldset disabled={!open}>
        <legend>Choose an option</legend>
        {options.map((o) => {
          const s = savings(o.regularCents, o.dealCents);
          return (
            <label className="option" key={o.id}>
              <input
                type="radio"
                name="option"
                value={o.id}
                data-label={o.label}
                checked={o.id === selected?.id}
                onChange={() => setOptionId(o.id)}
                disabled={o.soldOut}
              />
              <span>
                <span className="label">{o.label}</span>
                <span className="price">
                  <span className="now">{formatCents(o.dealCents)}</span>
                  {s.cents > 0 && <span className="was"><span className="visually-hidden">Regular price </span>{formatCents(o.regularCents)}</span>}
                  {s.cents > 0 && <span className="save">{`Save ${s.percent}%`}</span>}
                </span>
                {o.soldOut && <span className="meta">Sold out</span>}
                {!o.soldOut && o.remaining != null && o.remaining <= 10 && <span className="meta">{`${o.remaining} left`}</span>}
              </span>
            </label>
          );
        })}
        <div className="qty">
          <label htmlFor="qty">Quantity</label>
          <select id="qty" value={quantity} onChange={(e) => setQty(Number(e.target.value))}>
            {Array.from({ length: maxQty }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </fieldset>
      <div className="total" aria-live="polite">
        <span>Total</span>
        <span>{selected ? formatCents(selected.dealCents * quantity) : "—"}</span>
      </div>
      {scheduling && open && (
        <div className="notice" style={{ marginBottom: "1rem" }}>
          <strong>Book ahead with the business</strong>
          {scheduling}
        </div>
      )}
      <button className="btn btn-primary btn-block" type="submit" data-buy="true" disabled>
        {buyLabel}
      </button>
      <p className="fine">You get one voucher per item, by email and in My vouchers. Taxes and fees, if any, are shown before you pay.</p>
    </form>
  );
}
