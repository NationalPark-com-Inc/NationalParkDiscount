import type { Metadata } from "next";
import DealFilters from "@/components/deals/DealFilters";
import DealGrid from "@/components/deals/DealGrid";
import { parseDealFilter } from "@/lib/catalog/filters";
import { listCategories, listDeals, listParks, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title: "All deals near Yellowstone and Grand Teton",
    description: "Prepaid deals on trail rides, rafting, wildlife tours, dining and rentals in West Yellowstone, Gardiner, Cody, Jackson and Red Lodge.",
    alternates: { canonical: "/deals/" },
    // Filtered and searched views are for visitors, not search engines.
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function DealsPage({ searchParams }: { searchParams: Search }) {
  const sql = getSql();
  const [parks, towns, categories] = await Promise.all([listParks(sql), listTowns(sql), listCategories(sql)]);
  const launched = parks.filter((p) => p.launched);
  const filter = parseDealFilter(await searchParams, {
    parks: launched.map((p) => p.slug),
    towns: towns.map((t) => t.slug),
    categories: categories.map((c) => c.slug),
  });
  const deals = await listDeals(sql, filter);
  const filtered = Boolean(filter.q || filter.park || filter.town || filter.category);

  return (
    <div className="wrap listing-head">
      <p className="eyebrow">Yellowstone · Grand Teton</p>
      <h1>All deals</h1>
      <p className="dek measure">Buy ahead or on the road, then show your voucher at the business. Every price is the business&rsquo;s real regular price.</p>
      <DealFilters filter={filter} parks={launched} towns={towns} categories={categories} />
      <p className="result-count" role="status">
        {deals.length} {deals.length === 1 ? "deal" : "deals"}{filtered ? " match" : ""}
      </p>
      {deals.length > 0 ? (
        <DealGrid deals={deals} eagerFirst={3} />
      ) : (
        <div className="empty">
          <h2>No deals match those filters</h2>
          <p>Try another town or category, or <a href="/deals/">see every deal</a>.</p>
        </div>
      )}
    </div>
  );
}
