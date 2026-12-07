import type { DealSummary } from "@/lib/catalog/types";
import DealCard from "./DealCard";

export default function DealGrid({ deals, eagerFirst = 0 }: { deals: DealSummary[]; eagerFirst?: number }) {
  return (
    <ul className="deal-grid">
      {deals.map((d, i) => <DealCard key={d.id} deal={d} eager={i < eagerFirst} />)}
    </ul>
  );
}
