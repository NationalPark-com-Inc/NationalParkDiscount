import { NextResponse, type NextRequest } from "next/server";
import { getPark, getTown } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

// The home page finder submits here: to=park:<slug> or town:<slug>, and an optional search q.
// A place alone opens its page; a search opens /deals/ filtered to that place.
export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const [kind, slug] = (params.get("to") ?? "").split(":");
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const sql = getSql();
  const park = kind === "park" && slug ? await getPark(sql, slug) : null;
  const town = kind === "town" && slug ? await getTown(sql, slug) : null;

  let path = "/deals/";
  if (q) {
    const qs = new URLSearchParams({ q });
    if (park) qs.set("park", park.slug);
    if (town) qs.set("town", town.slug);
    path = `/deals/?${qs}`;
  } else if (park) path = `/parks/${park.slug}/`;
  else if (town) path = `/towns/${town.slug}/`;
  return NextResponse.redirect(new URL(path, req.nextUrl.origin), 303);
}
