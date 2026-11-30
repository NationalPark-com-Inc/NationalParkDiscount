import type { Metadata } from "next";
import SavedDeals from "@/components/SavedDeals";

export const metadata: Metadata = { title: "Saved deals" };

export default function SavedPage() {
  return (
    <section>
      <div className="eyebrow">Your trip</div>
      <h1 style={{ fontSize: "clamp(30px,5vw,46px)", fontWeight: 850, fontStretch: "80%", textTransform: "uppercase", marginTop: 6 }}>
        Saved deals
      </h1>
      <p className="town-intro">Tap the heart on any deal to keep it here. Saved deals stay on this phone, even without signal.</p>
      <SavedDeals />
    </section>
  );
}
