import "server-only";
import { listCategories, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";
import { PHOTO_KEYS, photoFor } from "@/lib/photos";

export async function dealFormOptions() {
  const sql = getSql();
  const [towns, categories] = await Promise.all([listTowns(sql), listCategories(sql)]);
  return {
    towns: towns.map((t) => ({ slug: t.slug, name: `${t.name}, ${t.state}` })),
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    photos: PHOTO_KEYS.map((k) => { const p = photoFor(k); return { key: k, alt: p.alt, src: p.src }; }),
  };
}
