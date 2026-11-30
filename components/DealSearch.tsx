"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import DealCard from "./DealCard";
import { CATEGORIES, DEALS, LIVE_TOWNS, townById } from "@/lib/data";

export default function DealSearch() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [town, setTown] = useState(params.get("town") ?? "");
  const [cat, setCat] = useState(params.get("category") ?? "");

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = DEALS.filter((d) => townById(d.town)?.live)
    .filter((d) => !town || d.town === town)
    .filter((d) => !cat || d.category === cat)
    .filter((d) => {
      const hay = `${d.title} ${d.business} ${d.terms} ${d.category} ${d.badge}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => Number(b.featured) - Number(a.featured));

  return (
    <>
      <div className="search-bar" role="search">
        <label htmlFor="s-q">
          Search
          <input id="s-q" type="search" placeholder="Rafting, breakfast, cabins…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label htmlFor="s-town">
          Town
          <select id="s-town" value={town} onChange={(e) => setTown(e.target.value)}>
            <option value="">All towns</option>
            {LIVE_TOWNS.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </label>
        <label htmlFor="s-cat">
          Category
          <select id="s-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="eyebrow" aria-live="polite">{results.length} {results.length === 1 ? "deal" : "deals"}</div>
      {results.length ? (
        <div className="deals" style={{ marginTop: 0 }}>
          {results.map((d) => (
            <DealCard key={d.id} deal={d} showTown />
          ))}
        </div>
      ) : (
        <div className="empty">No deals match. Try fewer words or another town.</div>
      )}
    </>
  );
}
