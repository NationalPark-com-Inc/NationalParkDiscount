import type { DealSummary } from "@/lib/catalog/types";
import { photoFor } from "@/lib/photos";
import Price from "./Price";

export default function DealCard({ deal, eager = false }: { deal: DealSummary; eager?: boolean }) {
  const p = photoFor(deal.photo.key);
  return (
    <li
      className="deal-card"
      data-category={deal.categorySlug}
      data-parks={deal.parkSlugs.join(" ")}
      data-towns={deal.townSlugs.join(" ")}
      data-price={deal.fromPriceCents}
      data-text={`${deal.title} ${deal.summary} ${deal.merchantName}`.toLowerCase()}
    >
      <div className="card-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${p.src}-640.webp`}
          srcSet={`${p.src}-640.webp 640w, ${p.src}-1200.webp 1200w`}
          sizes="(min-width: 1100px) 24rem, (min-width: 700px) 45vw, 100vw"
          alt={deal.photo.alt || p.alt}
          width={640}
          height={480}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
        {deal.isSample && <span className="tag">Sample offer</span>}
        {deal.soldOut && <span className="tag tag-sold">Sold out</span>}
      </div>
      <div className="card-body">
        <p className="meta">{deal.merchantName} · {deal.townNames.join(", ")}</p>
        <h3><a href={`/deals/${deal.slug}/`}>{deal.title}</a></h3>
        <p className="card-summary">{deal.summary}</p>
        <Price dealCents={deal.fromPriceCents} regularCents={deal.fromRegularCents} from />
      </div>
    </li>
  );
}
