import type { Crumb } from "@/components/site/Breadcrumbs";
import type { DealDetail } from "./catalog/types";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.nationalparkdiscounts.com").replace(/\/$/, "");

const abs = (path: string) => `${SITE_URL}${path}`;
const dollars = (cents: number) => (cents / 100).toFixed(2);

export function breadcrumbJsonLd(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.href) })),
  };
}

/** Product + AggregateOffer from real option prices only. Never ratings or reviews; never for sample deals. */
export function dealJsonLd(deal: DealDetail) {
  const prices = deal.options.map((o) => o.dealCents);
  const availability =
    deal.availability === "available" ? "https://schema.org/InStock"
    : deal.availability === "sold_out" ? "https://schema.org/SoldOut"
    : "https://schema.org/Discontinued";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: deal.title,
    description: deal.summary,
    image: abs(`/photos/${deal.photo.key}-1200.webp`),
    brand: { "@type": "Brand", name: deal.merchant.name },
    url: abs(`/deals/${deal.slug}/`),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: dollars(Math.min(...prices)),
      highPrice: dollars(Math.max(...prices)),
      offerCount: deal.options.length,
      availability,
    },
  };
}
