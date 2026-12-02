import type { Metadata } from "next";
import { Suspense } from "react";
import DealSearch from "@/components/DealSearch";

export const metadata: Metadata = { title: "All deals" };

export default function DealsPage() {
  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div>
        <div className="eyebrow">Browse for free</div>
        <h1 style={{ fontSize: "clamp(30px,5vw,46px)", fontWeight: 850, fontStretch: "80%", textTransform: "uppercase", marginTop: 6 }}>
          Find a deal
        </h1>
      </div>
      <Suspense>
        <DealSearch />
      </Suspense>
    </section>
  );
}
