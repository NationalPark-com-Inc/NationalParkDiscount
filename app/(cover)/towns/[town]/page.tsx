import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryRow from "@/components/deals/CategoryRow";
import DealGrid from "@/components/deals/DealGrid";
import Photo from "@/components/media/Photo";
import ComingSoon from "@/components/site/ComingSoon";
import { getTown, listCategories, listDeals, listLaunchParks } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

type Params = Promise<{ town: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const town = await getTown(getSql(), (await params).town);
  if (!town) return {};
  const parks = town.parks.map((p) => p.name).join(" and ");
  return {
    title: `${town.name}, ${town.state} deals near ${parks}`,
    description: `Prepaid deals from businesses in ${town.name}, ${town.state}, the gateway to ${parks}.`,
    alternates: { canonical: `/towns/${town.slug}/` },
    robots: town.dealCount ? undefined : { index: false, follow: true },
  };
}

export default async function TownPage({ params }: { params: Params }) {
  const sql = getSql();
  const town = await getTown(sql, (await params).town);
  if (!town) notFound();
  const [deals, categories, launchParks] = await Promise.all([
    listDeals(sql, { town: town.slug, sort: "relevance" }),
    listCategories(sql),
    listLaunchParks(sql),
  ]);

  return (
    <>
      <section className="hero short" aria-labelledby="town-title">
        <Photo photoKey={town.heroPhoto} eager caption={false} className="hero-photo" />
        <div className="hero-text wrap">
          <p className="eyebrow">Gateway town · {town.state}</p>
          <h1 id="town-title">{town.name}</h1>
          <p>
            {town.parks.map((p, i) => (
              <span key={p.slug}>
                {i > 0 && " · "}
                {p.entrance} of {p.name}
                {p.milesToEntrance != null && p.milesToEntrance >= 2 ? `, ${p.milesToEntrance} miles` : ""}
              </span>
            ))}
          </p>
        </div>
      </section>

      {deals.length === 0 ? (
        <ComingSoon name={town.name} launchParks={launchParks} />
      ) : (
        <>
          <section className="wrap section">
            {town.intro && <p className="dek measure">{town.intro}</p>}
            <p className="meta">
              Parks nearby: {town.parks.map((p, i) => (
                <span key={p.slug}>{i > 0 && ", "}<a href={`/parks/${p.slug}/`}>{p.name}</a></span>
              ))}
            </p>
            <CategoryRow categories={categories} base={(c) => `/deals/?town=${town.slug}&category=${c}`} />
          </section>
          <section className="wrap section" aria-labelledby="deals-title">
            <h2 id="deals-title">{deals.length} deals in {town.name}</h2>
            <DealGrid deals={deals} />
          </section>
        </>
      )}
    </>
  );
}
