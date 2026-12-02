"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DealCard from "./DealCard";
import { DEALS } from "@/lib/data";
import { getSaved } from "@/lib/pass-client";

export default function SavedDeals() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    const sync = () => setIds(getSaved());
    sync();
    window.addEventListener("npd-pass-change", sync);
    return () => window.removeEventListener("npd-pass-change", sync);
  }, []);
  if (ids === null) return null;
  const deals = DEALS.filter((d) => ids.includes(d.id));
  if (!deals.length) {
    return (
      <div className="empty" style={{ marginTop: 16 }}>
        No saved deals yet. <Link href="/deals">Browse all deals</Link> and tap ♡ to save one.
      </div>
    );
  }
  return (
    <div className="deals">
      {deals.map((d) => (
        <DealCard key={d.id} deal={d} showTown />
      ))}
    </div>
  );
}
