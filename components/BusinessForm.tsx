"use client";

import { useState } from "react";
import Link from "next/link";
import DealCard from "./DealCard";
import { CATEGORIES, TOWNS, type Category, type Deal, type TownId } from "@/lib/data";

const EMPTY = {
  business: "",
  town: "west-yellowstone",
  category: "Lodging",
  website: "",
  badge: "",
  featured: "",
  title: "",
  maxDiscount: "",
  blackout: "",
  terms: "",
  validFrom: "",
  validTo: "",
  contactName: "",
  phone: "",
  email: "",
  agree: false,
};

type FormState = typeof EMPTY;

export default function BusinessForm() {
  const [f, setF] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<{ email: string; demo: boolean; featured: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof FormState>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  const preview: Deal = {
    id: "preview",
    town: f.town as TownId,
    category: f.category as Category,
    business: f.business || "Your business name",
    badge: f.badge || "15% off",
    title: f.title || "Your offer headline",
    terms:
      [f.maxDiscount && `Max discount ${f.maxDiscount}`, f.blackout && `Blackout: ${f.blackout}`, f.terms].filter(Boolean).join(". ") ||
      "Your terms and limits appear here.",
    featured: Boolean(f.featured),
    sample: false,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/business", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = (await res.json()) as { ok?: boolean; demo?: boolean; error?: string };
      if (data.ok) setSentTo({ email: f.email, demo: Boolean(data.demo), featured: f.featured });
      else setError(data.error ?? "Something went wrong. Try again.");
    } catch {
      setError("We couldn't send your deal. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="done">
        <h2 style={{ fontSize: 20 }}>Check your email</h2>
        <p>
          We sent a confirmation link to <strong>{sentTo.email}</strong>. Your deal goes live after these steps:
        </p>
        <ol className="steps-done">
          <li>You click the link to confirm your email.</li>
          <li>We review the offer and terms.</li>
          <li>
            Your deal appears on the town page
            {sentTo.featured ? `, and we send you a payment link for your featured spot (${sentTo.featured})` : ""}.
          </li>
        </ol>
        {sentTo.demo && <p className="guess" style={{ marginTop: 12 }}>Demo mode: the database isn&apos;t connected, so nothing was saved or sent.</p>}
        <Link className="btn ghost" href="/">Back to home</Link>
      </div>
    );
  }

  return (
    <div className="form-layout">
      <form className="submit" onSubmit={submit} noValidate>
        <fieldset>
          <legend>Your business</legend>
          <label htmlFor="f-biz">Business name<input id="f-biz" value={f.business} onChange={set("business")} required autoComplete="organization" /></label>
          <div className="row">
            <label htmlFor="f-town">
              Town
              <select id="f-town" value={f.town} onChange={set("town")}>
                {TOWNS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}, {t.state}{t.live ? "" : " (coming soon)"}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="f-cat">
              Category
              <select id="f-cat" value={f.category} onChange={set("category")}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          <label htmlFor="f-web">Website <small>(optional)</small><input id="f-web" type="url" placeholder="https://" value={f.website} onChange={set("website")} /></label>
        </fieldset>
        <fieldset>
          <legend>Your offer</legend>
          <div className="row">
            <label htmlFor="f-badge">Short badge <small>e.g. 15% off</small><input id="f-badge" maxLength={16} value={f.badge} onChange={set("badge")} required /></label>
            <label htmlFor="f-feat">
              Placement
              <select id="f-feat" value={f.featured} onChange={set("featured")}>
                <option value="">Standard listing (free)</option>
                <option value="1 week">Featured · 1 week · $10</option>
                <option value="2 weeks">Featured · 2 weeks · $18</option>
                <option value="1 month">Featured · 1 month · $34</option>
              </select>
            </label>
          </div>
          <label htmlFor="f-title">Offer headline<input id="f-title" maxLength={80} placeholder="15% off two or more nights" value={f.title} onChange={set("title")} required /></label>
          <div className="row">
            <label htmlFor="f-max">Maximum discount <small>(optional)</small><input id="f-max" placeholder="$200" value={f.maxDiscount} onChange={set("maxDiscount")} /></label>
            <label htmlFor="f-blackout">Blackout dates <small>(optional)</small><input id="f-blackout" placeholder="Major holidays" value={f.blackout} onChange={set("blackout")} /></label>
          </div>
          <label htmlFor="f-terms">Other terms<textarea id="f-terms" placeholder="One per table, dine-in only…" value={f.terms} onChange={set("terms")} /></label>
          <div className="row">
            <label htmlFor="f-from">Valid from<input id="f-from" type="date" value={f.validFrom} onChange={set("validFrom")} /></label>
            <label htmlFor="f-to">Valid until<input id="f-to" type="date" value={f.validTo} onChange={set("validTo")} /></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Contact</legend>
          <div className="row">
            <label htmlFor="f-name">Your name<input id="f-name" value={f.contactName} onChange={set("contactName")} required autoComplete="name" /></label>
            <label htmlFor="f-phone">Phone<input id="f-phone" type="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" /></label>
          </div>
          <label htmlFor="f-email">Email<input id="f-email" type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></label>
          <label className="check" htmlFor="f-agree">
            <input id="f-agree" type="checkbox" checked={f.agree} onChange={set("agree")} /> I own or manage this business and will honor this
            offer for its stated dates.
          </label>
        </fieldset>
        <div className="err" role="alert">{error}</div>
        <button className="btn sulfur" type="submit" disabled={busy}>{busy ? "Sending…" : "Submit for review"}</button>
      </form>
      <aside className="preview">
        <div className="eyebrow">Live preview</div>
        <DealCard deal={preview} showTown />
        <p className="note">This is how your deal will look to visitors.</p>
      </aside>
    </div>
  );
}
