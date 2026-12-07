import type { Category } from "@/lib/catalog/types";

/** Category links; `base` decides where they point (all deals, or one park's deals). */
export default function CategoryRow({ categories, base, current }: { categories: Category[]; base: (slug: string) => string; current?: string }) {
  return (
    <ul className="category-row" aria-label="Categories">
      {categories.map((c) => (
        <li key={c.slug}>
          <a href={base(c.slug)} aria-current={c.slug === current ? "page" : undefined}>{c.name}</a>
        </li>
      ))}
    </ul>
  );
}
