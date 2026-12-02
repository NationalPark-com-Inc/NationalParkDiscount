import Link from "next/link";
import { townById, type Deal } from "@/lib/data";
import SaveButton from "./SaveButton";

export default function DealCard({ deal, showTown }: { deal: Deal; showTown?: boolean }) {
  const town = townById(deal.town);
  return (
    <article className={`deal${deal.featured ? " featured" : ""}`}>
      <div className="top">
        <span className="cat">
          {deal.featured && <span className="feat-flag">Featured</span>} {deal.category}
          {showTown && town ? ` · ${town.name}` : ""}
        </span>
        <span className="top-right">
          <span className="badge">{deal.badge}</span>
          {deal.id !== "preview" && <SaveButton dealId={deal.id} />}
        </span>
      </div>
      <div className="body">
        <h3>{deal.title}</h3>
        <div className="biz">
          {deal.business}
          {deal.sample && <span className="sample">Sample</span>}
        </div>
        <p>{deal.terms}</p>
      </div>
      <div className="foot">
        <span>One per pass holder</span>
        <Link href={`/deals/${deal.id}`}>See deal →</Link>
      </div>
    </article>
  );
}
