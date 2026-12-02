import type { Metadata } from "next";
import PassCheckout from "@/components/PassCheckout";
import { LIVE_TOWNS } from "@/lib/data";

export const metadata: Metadata = { title: "Traveler pass" };

function listNames(names: string[]) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join("");
}

export default function PassPage() {
  return (
    <>
      <section>
        <div className="eyebrow">For travelers</div>
        <h1 style={{ fontSize: "clamp(30px,5vw,46px)", fontWeight: 850, fontStretch: "80%", textTransform: "uppercase", marginTop: 6 }}>
          One pass, every gateway town
        </h1>
        <p className="town-intro">
          Unlock every deal in {listNames(LIVE_TOWNS.map((t) => t.name))}, plus new towns as they open. Your pass starts when you buy it.
        </p>
      </section>
      <PassCheckout />
    </>
  );
}
