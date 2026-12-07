import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DealGrid from "@/components/deals/DealGrid";
import DealStatusNotice from "@/components/deals/DealStatusNotice";
import PurchasePanel from "@/components/deals/PurchasePanel";
import Photo from "@/components/media/Photo";
import Breadcrumbs, { type Crumb } from "@/components/site/Breadcrumbs";
import { getDealBySlug, relatedDeals } from "@/lib/catalog/queries";
import type { DealDetail } from "@/lib/catalog/types";
import { getSql } from "@/lib/db";
import { directionsHref, formatDay, formatInstant, telHref } from "@/lib/format";
import { formatCents } from "@/lib/money";
import { dealJsonLd, breadcrumbJsonLd } from "@/lib/seo";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const deal = await getDealBySlug(getSql(), (await params).slug);
  if (!deal) return {};
  const town = deal.towns[0];
  return {
    title: `${deal.title}${deal.isSample ? " (sample)" : ""}`,
    description: `${deal.summary} From ${formatCents(deal.fromPriceCents)} at ${deal.merchant.name}${town ? `, ${town.name}, ${town.state}` : ""}.`,
    alternates: { canonical: `/deals/${deal.slug}/` },
    // Sample deals and deals that can't be bought stay out of search.
    robots: !deal.isSample && (deal.availability === "available" || deal.availability === "sold_out") ? undefined : { index: false, follow: true },
    openGraph: { images: [`/photos/${deal.photo.key}-1200.webp`] },
  };
}

function crumbs(deal: DealDetail): Crumb[] {
  const park = deal.parks[0];
  const town = deal.towns[0];
  const out: Crumb[] = [];
  if (park) out.push({ name: park.name, href: `/parks/${park.slug}/` });
  if (town) out.push({ name: town.name, href: `/towns/${town.slug}/` });
  if (park) out.push({ name: deal.categoryName, href: `/parks/${park.slug}/${deal.categorySlug}/` });
  out.push({ name: deal.title, href: `/deals/${deal.slug}/` });
  return out;
}

export default async function DealPage({ params }: { params: Params }) {
  const sql = getSql();
  const deal = await getDealBySlug(sql, (await params).slug);
  if (!deal) notFound();
  const related = await relatedDeals(sql, deal, 3);
  const loc = deal.locations[0];
  const address = loc ? [loc.addressLine1, loc.addressLine2, `${loc.city}, ${loc.state} ${loc.postalCode}`].filter(Boolean).join(", ") : null;
  const phone = loc?.phone ?? deal.merchant.phone;
  const items = crumbs(deal);
  const jsonLd = [breadcrumbJsonLd(items), ...(deal.isSample ? [] : [dealJsonLd(deal)])];

  return (
    <article className="wrap deal-top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Breadcrumbs items={items} />
      <DealStatusNotice availability={deal.availability} saleStartsAt={deal.saleStartsAt} />

      <div className="deal-layout">
        <div className="deal-main-top">
          <header className="deal-title">
            <p className="deal-merchant">
              {deal.merchant.name}
              {deal.isSample && <span className="tag" style={{ marginLeft: "0.6rem", background: "var(--stone)" }}>Sample offer</span>}
            </p>
            <h1>{deal.title}</h1>
            <p className="meta">{loc ? `${loc.city}, ${loc.state}` : deal.townNames.join(", ")} · {deal.categoryName}</p>
          </header>
          <div className="deal-gallery">
            <Photo photoKey={deal.images[0]?.key ?? deal.photo.key} alt={deal.images[0]?.alt} eager sizes="(min-width: 900px) 60vw, 100vw" />
          </div>
          {deal.isSample && (
            <p className="notice" style={{ marginTop: "1.5rem" }}>
              <strong>This is a sample offer.</strong>
              The business, prices and address are invented to show how NationalParkDiscounts.com works.
            </p>
          )}
        </div>

        <aside className="deal-aside">
          <PurchasePanel
            options={deal.options}
            maxPerOrder={deal.maxPerOrder}
            availability={deal.availability}
            isSample={deal.isSample}
            scheduling={deal.schedulingRequired ? (deal.schedulingInstructions ?? "Contact the business to book a time.") : null}
          />
        </aside>

        <div className="deal-main-rest">
          <div className="deal-sections">
            <section aria-labelledby="about">
              <h2 id="about">About this deal</h2>
              <p className="dek" style={{ fontSize: "var(--s0)", color: "var(--ink)" }}>{deal.summary}</p>
              <p>{deal.description}</p>
              <dl className="facts">
                {deal.duration && <div><dt>Duration</dt><dd>{deal.duration}</dd></div>}
                {deal.goodFor && <div><dt>Good for</dt><dd>{deal.goodFor}</dd></div>}
                <div><dt>Use it</dt><dd>{formatDay(deal.validFrom)} – {formatDay(deal.validUntil)}</dd></div>
              </dl>
            </section>

            <section aria-labelledby="included">
              <h2 id="included">What&rsquo;s included</h2>
              <ul>{deal.included.map((x) => <li key={x}>{x}</li>)}</ul>
              {deal.notIncluded.length > 0 && (
                <>
                  <h3>Not included</h3>
                  <ul>{deal.notIncluded.map((x) => <li key={x}>{x}</li>)}</ul>
                </>
              )}
              {deal.practicalInfo && <p>{deal.practicalInfo}</p>}
            </section>

            <section aria-labelledby="terms">
              <h2 id="terms">Terms</h2>
              <ul>
                <li>On sale until {formatInstant(deal.saleEndsAt)}.</li>
                <li>Valid {formatDay(deal.validFrom)} to {formatDay(deal.validUntil)}.{deal.blackoutDates ? ` Not valid ${deal.blackoutDates}.` : ""}</li>
                <li>Up to {deal.maxPerOrder} per order{deal.maxPerCustomer ? `, ${deal.maxPerCustomer} per customer` : ""}.</li>
                {deal.restrictions.map((r) => <li key={r}>{r}</li>)}
                {deal.cancellationPolicy && <li>{deal.cancellationPolicy}</li>}
              </ul>
            </section>

            <section aria-labelledby="redeem">
              <h2 id="redeem">How to use your voucher</h2>
              <ol>
                {deal.schedulingRequired && <li>{deal.schedulingInstructions ?? "Contact the business to book a time before you go, and give them your voucher code."}</li>}
                <li>{deal.redemptionInstructions ?? "Show your voucher at the business on your phone or printed."}</li>
                <li>Staff scan the QR code or enter the code. Each voucher can be used once.</li>
              </ol>
            </section>

            <section aria-labelledby="business">
              <h2 id="business">{deal.merchant.name}</h2>
              {deal.merchant.description && <p>{deal.merchant.description}</p>}
              <div className="business-card">
                {address && <span>{address}</span>}
                {phone && <a href={telHref(phone)}>{phone}</a>}
                {deal.merchant.website && <a href={deal.merchant.website} rel="noopener">Website</a>}
                {address && <a href={directionsHref(address)} rel="noopener">Get directions</a>}
              </div>
            </section>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section" aria-labelledby="related">
          <h2 id="related">More deals nearby</h2>
          <DealGrid deals={related} />
        </section>
      )}
    </article>
  );
}
