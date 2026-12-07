import type { Category, DealFilter, Park, Town } from "@/lib/catalog/types";

type Props = { filter: DealFilter; parks: Park[]; towns: Town[]; categories: Category[]; action?: string };

/** A plain GET form, so filtering works without JavaScript and every result has a shareable URL. */
export default function DealFilters({ filter, parks, towns, categories, action = "/deals/" }: Props) {
  return (
    <form className="filters" action={action} method="get" role="search" aria-label="Filter deals">
      <div>
        <label htmlFor="f-q">Search</label>
        <input id="f-q" name="q" type="search" defaultValue={filter.q ?? ""} placeholder="Rafting, dinner, horseback…" />
      </div>
      <div>
        <label htmlFor="f-where">Park</label>
        <select id="f-where" name="park" defaultValue={filter.park ?? ""}>
          <option value="">Any park</option>
          {parks.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-town">Town</label>
        <select id="f-town" name="town" defaultValue={filter.town ?? ""}>
          <option value="">Any town</option>
          {towns.map((t) => <option key={t.slug} value={t.slug}>{t.name}, {t.state}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-cat">Category</label>
        <select id="f-cat" name="category" defaultValue={filter.category ?? ""}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="f-sort">Sort</label>
        <select id="f-sort" name="sort" defaultValue={filter.sort}>
          <option value="relevance">Recommended</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </div>
      <button className="btn btn-primary" type="submit">Show deals</button>
    </form>
  );
}
