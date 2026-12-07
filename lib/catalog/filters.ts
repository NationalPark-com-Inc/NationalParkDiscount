import type { DealFilter, DealSort } from "./types";

const SORTS: DealSort[] = ["relevance", "price-asc", "price-desc"];

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Turn /deals/ query params into a filter, silently dropping anything unknown or malformed. */
export function parseDealFilter(
  params: Params,
  known: { parks: string[]; towns: string[]; categories: string[] },
): DealFilter {
  const f: DealFilter = { sort: "relevance" };
  const park = one(params.park);
  const town = one(params.town);
  const category = one(params.category);
  const sort = one(params.sort);
  const q = one(params.q)?.trim().slice(0, 80);
  if (park && known.parks.includes(park)) f.park = park;
  if (town && known.towns.includes(town)) f.town = town;
  if (category && known.categories.includes(category)) f.category = category;
  if (sort && (SORTS as string[]).includes(sort)) f.sort = sort as DealSort;
  if (q) f.q = q;
  return f;
}
