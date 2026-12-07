import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryRow from "@/components/deals/CategoryRow";
import DealGrid from "@/components/deals/DealGrid";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import { getCategory, getPark, listCategories, listDeals } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

type Params = Promise<{ park: string; category: string }>;

async function load(params: Params) {
  const sql = getSql();
  const p = await params;
  const [park, category] = await Promise.all([getPark(sql, p.park), getCategory(sql, p.category)]);
  return { sql, park, category };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { sql, park, category } = await load(params);
  if (!park || !category) return {};
  const deals = await listDeals(sql, { park: park.slug, category: category.slug, sort: "relevance" });
  return {
    title: `${category.name} near ${park.name}`,
    description: `Prepaid ${category.name.toLowerCase()} deals in and around ${park.name} National Park.`,
    alternates: { canonical: `/parks/${park.slug}/${category.slug}/` },
    robots: deals.length ? undefined : { index: false, follow: true },
  };
}

export default async function ParkCategoryPage({ params }: { params: Params }) {
  const { sql, park, category } = await load(params);
  if (!park || !category) notFound();
  const [deals, categories] = await Promise.all([
    listDeals(sql, { park: park.slug, category: category.slug, sort: "relevance" }),
    listCategories(sql),
  ]);
  return (
    <div className="wrap listing-head">
      <Breadcrumbs items={[{ name: "Parks", href: "/parks/" }, { name: park.name, href: `/parks/${park.slug}/` }, { name: category.name, href: `/parks/${park.slug}/${category.slug}/` }]} />
      <h1>{category.name} near {park.name}</h1>
      {category.description && <p className="dek measure">{category.description}</p>}
      <CategoryRow categories={categories} base={(c) => `/parks/${park.slug}/${c}/`} current={category.slug} />
      <div className="section">
        {deals.length ? (
          <DealGrid deals={deals} eagerFirst={3} />
        ) : (
          <div className="empty">
            <h2>No {category.name.toLowerCase()} deals here yet</h2>
            <p><a href={`/parks/${park.slug}/`}>See every deal near {park.name}</a>.</p>
          </div>
        )}
      </div>
    </div>
  );
}
