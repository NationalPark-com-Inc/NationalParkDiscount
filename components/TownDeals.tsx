"use client";

import { useState } from "react";
import Link from "next/link";
import DealCard from "./DealCard";
import { CATEGORIES, type Deal } from "@/lib/data";

export default function TownDeals({ deals, townName }: { deals: Deal[]; townName: string }) {
  const [cat, setCat] = useState<string>("All");
  const list = deals.filter((d) => cat === "All" || d.category === cat);
  return (
    <section>
      <div className="chips" role="group" aria-label="Filter by category">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
            {c}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="deals">
          {list.map((d) => (
            <DealCard key={d.id} deal={d} />
          ))}
        </div>
      ) : (
        <div className="empty" style={{ marginTop: 16 }}>
          No {cat.toLowerCase()} deals in {townName} yet. <Link href="/business">Own a business here? List a deal.</Link>
        </div>
      )}
    </section>
  );
}
