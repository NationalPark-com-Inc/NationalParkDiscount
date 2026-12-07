import type { MetadataRoute } from "next";
import { listParkCategoryPairs, listParks, listPublishedDealSlugs, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

// Only pages with live, real content: parks and towns with deals, park × category pages with deals,
// and deals on sale now. Sample deals never go in.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sql = getSql();
  const [parks, towns, pairs, deals] = await Promise.all([
    listParks(sql), listTowns(sql), listParkCategoryPairs(sql), listPublishedDealSlugs(sql),
  ]);
  const url = (p: string) => `${SITE_URL}${p}`;
  return [
    ...["/", "/deals/", "/parks/", "/for-businesses/", "/how-it-works/", "/help/"].map((p) => ({ url: url(p) })),
    ...parks.filter((p) => p.dealCount > 0).map((p) => ({ url: url(`/parks/${p.slug}/`) })),
    ...towns.filter((t) => t.dealCount > 0).map((t) => ({ url: url(`/towns/${t.slug}/`) })),
    ...pairs.map((p) => ({ url: url(`/parks/${p.park}/${p.category}/`) })),
    ...deals.filter((d) => !d.isSample).map((d) => ({ url: url(`/deals/${d.slug}/`), lastModified: d.updatedAt })),
  ];
}
