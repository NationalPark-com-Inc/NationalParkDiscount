// Read-only catalog queries. Every function takes the connection so pages use the shared pool
// (lib/db.ts) and tests use a throwaway database.
import type postgres from "postgres";
import type {
  Availability, Category, DealDetail, DealFilter, DealOption, DealPhoto, DealSummary, Park, Town,
} from "./types";

type Sql = postgres.Sql | postgres.TransactionSql;
type Row = Record<string, any>;

// ───────────── Places and categories ─────────────

const parkCols = (sql: Sql) => sql`
  p.id, p.slug, p.name, p.states, p.region, p.blurb, p.intro, p.hero_photo, p.launched,
  (select count(*)::int from deal_park dp join published_deal d on d.id = dp.deal_id where dp.park_id = p.id) as deal_count`;

const toPark = (r: Row): Park => ({
  id: r.id, slug: r.slug, name: r.name, states: r.states, region: r.region, blurb: r.blurb,
  intro: r.intro, heroPhoto: r.hero_photo, launched: r.launched, dealCount: r.deal_count,
});

export async function listParks(sql: Sql): Promise<Park[]> {
  const rows = await sql`select ${parkCols(sql)} from park p order by p.launched desc, p.name`;
  return rows.map(toPark);
}

export async function listLaunchParks(sql: Sql): Promise<Park[]> {
  const rows = await sql`select ${parkCols(sql)} from park p where p.launched order by p.name desc`;
  return rows.map(toPark);
}

export async function getPark(sql: Sql, slug: string): Promise<Park | null> {
  const [r] = await sql`select ${parkCols(sql)} from park p where p.slug = ${slug}`;
  return r ? toPark(r) : null;
}

const townSelect = (sql: Sql) => sql`
  select t.id, t.slug, t.name, t.state, t.intro, t.hero_photo, t.launched,
    coalesce((select json_agg(json_build_object('slug', p.slug, 'name', p.name, 'entrance', pt.entrance,
                'milesToEntrance', pt.miles_to_entrance) order by pt.miles_to_entrance)
              from park_town pt join park p on p.id = pt.park_id where pt.town_id = t.id), '[]') as parks,
    (select count(*)::int from deal_town dt join published_deal d on d.id = dt.deal_id where dt.town_id = t.id) as deal_count
  from town t`;

const toTown = (r: Row): Town => ({
  id: r.id, slug: r.slug, name: r.name, state: r.state, intro: r.intro, heroPhoto: r.hero_photo,
  launched: r.launched, dealCount: r.deal_count,
  parks: r.parks.map((p: Row) => ({ ...p, milesToEntrance: p.milesToEntrance == null ? null : Number(p.milesToEntrance) })),
});

export async function listTowns(sql: Sql): Promise<Town[]> {
  const rows = await sql`${townSelect(sql)} order by t.name`;
  return rows.map(toTown);
}

export async function listTownsForPark(sql: Sql, parkSlug: string): Promise<Town[]> {
  const rows = await sql`${townSelect(sql)}
    where exists (select 1 from park_town pt join park p on p.id = pt.park_id where pt.town_id = t.id and p.slug = ${parkSlug})
    order by t.name`;
  return rows.map(toTown);
}

export async function getTown(sql: Sql, slug: string): Promise<Town | null> {
  const [r] = await sql`${townSelect(sql)} where t.slug = ${slug}`;
  return r ? toTown(r) : null;
}

const toCategory = (r: Row): Category => ({
  id: r.id, slug: r.slug, name: r.name, description: r.description, sortOrder: r.sort_order,
});

export async function listCategories(sql: Sql): Promise<Category[]> {
  return (await sql`select * from category order by sort_order`).map(toCategory);
}

export async function getCategory(sql: Sql, slug: string): Promise<Category | null> {
  const [r] = await sql`select * from category where slug = ${slug}`;
  return r ? toCategory(r) : null;
}

// ───────────── Deals ─────────────

/** Columns shared by cards and the detail page. `src` is published_deal (listings) or deal (detail). */
const dealSelect = (sql: Sql, src: postgres.PendingQuery<Row[]>) => sql`
  select d.*, d.valid_from::text as valid_from_text, d.valid_until::text as valid_until_text,
    m.slug as merchant_slug, m.name as merchant_name, m.description as merchant_description,
    m.phone as merchant_phone, m.website as merchant_website,
    c.slug as category_slug, c.name as category_name,
    coalesce((select array_agg(t.slug::text order by t.name) from deal_town dt join town t on t.id = dt.town_id where dt.deal_id = d.id), '{}') as town_slugs,
    coalesce((select array_agg(t.name order by t.name) from deal_town dt join town t on t.id = dt.town_id where dt.deal_id = d.id), '{}') as town_names,
    coalesce((select array_agg(p.slug::text order by p.name) from deal_park dp join park p on p.id = dp.park_id where dp.deal_id = d.id), '{}') as park_slugs,
    img.photo as img_photo, img.alt as img_alt, img.credit as img_credit, img.license as img_license, img.source_url as img_source,
    price.deal_price_cents as from_price, price.regular_price_cents as from_regular,
    not exists (select 1 from deal_option o where o.deal_id = d.id and o.active
                and (o.inventory_cap is null or o.sold_count < o.inventory_cap)) as sold_out
  from ${src} d
  join merchant m on m.id = d.merchant_id and m.status = 'approved'
  join category c on c.id = d.category_id
  left join lateral (select * from deal_image i where i.deal_id = d.id order by i.sort_order limit 1) img on true
  join lateral (
    select o.deal_price_cents, o.regular_price_cents from deal_option o
    where o.deal_id = d.id and o.active
    order by (o.inventory_cap is not null and o.sold_count >= o.inventory_cap), o.deal_price_cents
    limit 1) price on true`;

const toPhoto = (r: Row): DealPhoto => ({
  key: r.img_photo ?? "yellowstone", alt: r.img_alt ?? "", credit: r.img_credit ?? "",
  license: r.img_license ?? null, sourceUrl: r.img_source ?? null,
});

const toSummary = (r: Row): DealSummary => ({
  id: r.id, slug: r.slug, title: r.title, summary: r.summary, merchantName: r.merchant_name,
  townSlugs: r.town_slugs, townNames: r.town_names, parkSlugs: r.park_slugs,
  categorySlug: r.category_slug, categoryName: r.category_name, photo: toPhoto(r),
  fromPriceCents: r.from_price, fromRegularCents: r.from_regular,
  isSample: r.is_sample, soldOut: r.sold_out, schedulingRequired: r.scheduling_required,
});

const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%`;

export async function listDeals(sql: Sql, f: DealFilter, limit = 60): Promise<DealSummary[]> {
  const pattern = f.q ? likePattern(f.q) : null;
  const order =
    f.sort === "price-asc" ? sql`from_price asc, title`
    : f.sort === "price-desc" ? sql`from_price desc, title`
    : pattern ? sql`(title ilike ${pattern}) desc, featured_rank asc nulls last, created_at desc, title`
    : sql`featured_rank asc nulls last, created_at desc, title`;
  const rows = await sql`
    select * from (${dealSelect(sql, sql`published_deal`)}) x
    where true
      ${f.park ? sql`and ${f.park} = any(park_slugs)` : sql``}
      ${f.town ? sql`and ${f.town} = any(town_slugs)` : sql``}
      ${f.category ? sql`and category_slug = ${f.category}` : sql``}
      ${pattern ? sql`and (title ilike ${pattern} or summary ilike ${pattern} or merchant_name ilike ${pattern} or description ilike ${pattern})` : sql``}
    order by ${order}
    limit ${limit}`;
  return rows.map(toSummary);
}

export async function listFeaturedDeals(sql: Sql, limit = 6): Promise<DealSummary[]> {
  return listDeals(sql, { sort: "relevance" }, limit);
}

function availabilityOf(r: Row, options: DealOption[]): Availability {
  const now = Date.now();
  if (r.status === "expired" || now >= new Date(r.sale_ends_at).getTime()) return "ended";
  if (r.status === "paused") return "paused";
  if (now < new Date(r.sale_starts_at).getTime()) return "upcoming";
  if (options.length === 0 || options.every((o) => o.soldOut)) return "sold_out";
  return "available";
}

/** Any deal a visitor may land on: live, paused or ended, from an approved business. Drafts return null. */
export async function getDealBySlug(sql: Sql, slug: string): Promise<DealDetail | null> {
  const [r] = await sql`
    select * from (${dealSelect(sql, sql`deal`)}) x
    where slug = ${slug} and status in ('active', 'paused', 'expired')`;
  if (!r) return null;

  const [options, images, locations, parks, towns] = await Promise.all([
    sql`select * from deal_option where deal_id = ${r.id} and active order by sort_order, deal_price_cents`,
    sql`select photo as img_photo, alt as img_alt, credit as img_credit, license as img_license, source_url as img_source
        from deal_image where deal_id = ${r.id} order by sort_order`,
    sql`select ml.* from deal_location dl join merchant_location ml on ml.id = dl.location_id where dl.deal_id = ${r.id}`,
    sql`select p.slug, p.name from deal_park dp join park p on p.id = dp.park_id where dp.deal_id = ${r.id} order by p.name`,
    sql`select t.slug, t.name, t.state from deal_town dt join town t on t.id = dt.town_id where dt.deal_id = ${r.id} order by t.name`,
  ]);

  const opts: DealOption[] = options.map((o) => {
    const remaining = o.inventory_cap == null ? null : Math.max(0, o.inventory_cap - o.sold_count);
    return { id: o.id, label: o.label, regularCents: o.regular_price_cents, dealCents: o.deal_price_cents, remaining, soldOut: remaining === 0 };
  });

  return {
    ...toSummary(r),
    description: r.description, included: r.included, notIncluded: r.not_included, goodFor: r.good_for,
    duration: r.duration, practicalInfo: r.practical_info, restrictions: r.restrictions,
    cancellationPolicy: r.cancellation_policy, redemptionInstructions: r.redemption_instructions,
    schedulingInstructions: r.scheduling_instructions, saleStartsAt: r.sale_starts_at, saleEndsAt: r.sale_ends_at,
    validFrom: r.valid_from_text, validUntil: r.valid_until_text, blackoutDates: r.blackout_dates,
    maxPerOrder: r.max_per_order, maxPerCustomer: r.max_per_customer,
    availability: availabilityOf(r, opts), options: opts, images: images.map(toPhoto),
    merchant: { slug: r.merchant_slug, name: r.merchant_name, description: r.merchant_description, phone: r.merchant_phone, website: r.merchant_website },
    locations: locations.map((l) => ({
      label: l.label, addressLine1: l.address_line1, addressLine2: l.address_line2, city: l.city,
      state: l.state, postalCode: l.postal_code, phone: l.phone,
    })),
    parks: parks.map((p) => ({ slug: p.slug, name: p.name })),
    towns: towns.map((t) => ({ slug: t.slug, name: t.name, state: t.state })),
    updatedAt: r.updated_at,
  };
}

/** Live deals in the same towns, then the same parks; never the deal itself. */
export async function relatedDeals(sql: Sql, deal: DealSummary, limit = 3): Promise<DealSummary[]> {
  const rows = await sql`
    select * from (${dealSelect(sql, sql`published_deal`)}) x
    where id <> ${deal.id} and not sold_out
      and (town_slugs && ${deal.townSlugs}::text[] or park_slugs && ${deal.parkSlugs}::text[])
    order by (town_slugs && ${deal.townSlugs}::text[]) desc, featured_rank asc nulls last, title
    limit ${limit}`;
  return rows.map(toSummary);
}

export async function hasLiveSampleDeals(sql: Sql): Promise<boolean> {
  const [r] = await sql`select exists (select 1 from published_deal where is_sample) as live`;
  return r.live;
}

/** Slugs for the sitemap: deals that are on sale now. */
export async function listPublishedDealSlugs(sql: Sql): Promise<{ slug: string; updatedAt: Date; isSample: boolean }[]> {
  const rows = await sql`select slug, updated_at, is_sample from published_deal order by slug`;
  return rows.map((r) => ({ slug: r.slug, updatedAt: r.updated_at, isSample: r.is_sample }));
}

/** Park × category pairs that have live deals (indexable listing pages). */
export async function listParkCategoryPairs(sql: Sql): Promise<{ park: string; category: string }[]> {
  const rows = await sql`
    select distinct p.slug as park, c.slug as category
    from published_deal d join deal_park dp on dp.deal_id = d.id join park p on p.id = dp.park_id
    join category c on c.id = d.category_id order by 1, 2`;
  return rows.map((r) => ({ park: r.park, category: r.category }));
}
