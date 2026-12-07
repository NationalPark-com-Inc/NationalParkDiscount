import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryRow from "@/components/deals/CategoryRow";
import DealGrid from "@/components/deals/DealGrid";
import Photo from "@/components/media/Photo";
import ComingSoon from "@/components/site/ComingSoon";
import { getPark, listCategories, listDeals, listLaunchParks, listTownsForPark } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

type Params = Promise<{ park: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const park = await getPark(getSql(), (await params).park);
  if (!park) return {};
  return {
    title: `${park.name} National Park deals`,
    description: park.dealCount
      ? `${park.dealCount} prepaid deals on tours, activities, dining and rentals in and around ${park.name} National Park.`
      : `Deals near ${park.name} National Park are coming soon.`,
    alternates: { canonical: `/parks/${park.slug}/` },
    robots: park.dealCount ? undefined : { index: false, follow: true },
  };
}

export default async function ParkPage({ params }: { params: Params }) {
  const sql = getSql();
  const park = await getPark(sql, (await params).park);
  if (!park) notFound();
  const [deals, towns, categories, launchParks] = await Promise.all([
    listDeals(sql, { park: park.slug, sort: "relevance" }),
    listTownsForPark(sql, park.slug),
    listCategories(sql),
    listLaunchParks(sql),
  ]);

  return (
    <>
      <section className="hero short" aria-labelledby="park-title">
        <Photo photoKey={park.heroPhoto ?? park.slug} eager caption={false} className="hero-photo" />
        <div className="hero-text wrap">
          <p className="eyebrow">{park.states.join(", ")} · National Park</p>
          <h1 id="park-title">{park.name}</h1>
          <p>{park.blurb}</p>
        </div>
      </section>

      {deals.length === 0 ? (
        <ComingSoon name={park.name} launchParks={launchParks} />
      ) : (
        <>
          <section className="wrap section">
            <div className="split">
              <div className="measure">{park.intro && <p className="dek">{park.intro}</p>}</div>
              <div>
                <h2 style={{ fontSize: "var(--s1)" }}>Gateway towns</h2>
                <ul className="towns-strip">
                  {towns.map((t) => {
                    const link = t.parks.find((p) => p.slug === park.slug);
                    return (
                      <li key={t.slug}>
                        <a href={`/towns/${t.slug}/`}>
                          <strong>{t.name}, {t.state}</strong>
                          <span className="meta">{link?.entrance}{t.dealCount ? ` · ${t.dealCount} deals` : ""}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <CategoryRow categories={categories} base={(c) => `/parks/${park.slug}/${c}/`} />
          </section>
          <section className="wrap section" aria-labelledby="deals-title">
            <h2 id="deals-title">{deals.length} deals in and around {park.name}</h2>
            <DealGrid deals={deals} />
          </section>
        </>
      )}
    </>
  );
}
