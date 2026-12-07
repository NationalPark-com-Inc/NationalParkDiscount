import type { Metadata } from "next";
import { listCategories, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";
import ApplyForm from "./ApplyForm";

export const metadata: Metadata = {
  title: "Apply to list your deals",
  description: "Apply to sell prepaid deals to travelers visiting Yellowstone and Grand Teton. Free to list; 15% commission on redeemed vouchers.",
  alternates: { canonical: "/for-businesses/apply/" },
};

export default async function Apply() {
  const sql = getSql();
  const [towns, categories] = await Promise.all([listTowns(sql), listCategories(sql)]);
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <p className="eyebrow">For businesses</p>
        <h1>Apply to list your deals</h1>
        <p className="dek">Takes about five minutes. We review every business before it goes live.</p>
        <ApplyForm
          formKey={crypto.randomUUID()}
          towns={towns.map((t) => ({ slug: t.slug, name: `${t.name}, ${t.state}` }))}
          categories={categories.map((c) => ({ slug: c.slug, name: c.name }))}
        />
      </div>
    </div>
  );
}
