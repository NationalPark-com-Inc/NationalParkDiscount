"use client";

import { useState } from "react";
import Link from "next/link";
import { PASSES } from "@/lib/data";
import { formatDate, passUntil, setPass } from "@/lib/pass-client";
import { usePass } from "./usePass";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function PassCheckout() {
  const { pass } = usePass();
  const [plan, setPlan] = useState<(typeof PASSES)[number] | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (pass) {
    return (
      <section className="panel" style={{ maxWidth: 520 }}>
        <h2 style={{ fontSize: 22 }}>Your pass is active</h2>
        <p style={{ margin: 0 }}>
          {pass.name} · {pass.plan} · valid until {formatDate(pass.until)}
        </p>
        <Link className="btn" href="/">Find deals</Link>
      </section>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!plan) return;
    if (!name.trim()) return setError("Enter the name to show on your pass.");
    if (!EMAIL_RE.test(email.trim())) return setError("Enter a valid email address, like you@example.com.");
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passId: plan.id, name, email }),
      });
      const data = (await res.json()) as { url?: string; demo?: boolean; error?: string };
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.demo) {
        setPass({ name: name.trim(), plan: plan.name, email: email.trim(), until: passUntil(plan.days) });
        return;
      }
      setError(data.error ?? "Checkout didn't start. Try again in a moment.");
    } catch {
      setError("Checkout didn't start. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="plans" style={{ maxWidth: 640 }}>
        {PASSES.map((p) => (
          <div key={p.id} className={`plan${p.days === 7 ? " best" : ""}`}>
            <div className="eyebrow">{p.days === 7 ? "Best value" : "Pass"}</div>
            <div className="price">
              ${p.priceUsd} <small>one-time</small>
            </div>
            <h3 style={{ fontSize: 18 }}>{p.name}</h3>
            <p style={{ margin: 0, color: "var(--muted)", fontSize: 14.5 }}>{p.blurb}</p>
            <button className={`btn${p.days === 7 ? "" : " ghost"}`} type="button" onClick={() => setPlan(p)}>
              Choose
            </button>
          </div>
        ))}
      </div>
      {plan && (
        <form className="submit" onSubmit={submit} noValidate style={{ maxWidth: 520 }}>
          <fieldset>
            <legend>Checkout · {plan.name}</legend>
            <label htmlFor="p-name">
              Name shown on your pass
              <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
            <label htmlFor="p-email">
              Email
              <input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
          </fieldset>
          <div className="err" role="alert">{error}</div>
          <button className="btn sulfur" type="submit" disabled={busy}>
            {busy ? "Starting checkout…" : `Pay $${plan.priceUsd}`}
          </button>
        </form>
      )}
    </>
  );
}
