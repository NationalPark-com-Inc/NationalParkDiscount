import type { Metadata } from "next";
import { listParks } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";

export const metadata: Metadata = {
  title: "National parks",
  description: "Deals near America's national parks, starting with Yellowstone and Grand Teton. More parks are coming.",
  alternates: { canonical: "/parks/" },
};

export default async function ParksIndex() {
  const parks = await listParks(getSql());
  const launched = parks.filter((p) => p.launched);
  return (
    <div className="wrap listing-head">
      <h1>National parks</h1>
      <p className="dek measure">We&rsquo;re starting with Yellowstone and Grand Teton and adding parks as local businesses join.</p>
      <ul className="towns-strip" style={{ margin: "2.5rem 0 4rem" }}>
        {launched.map((p) => (
          <li key={p.slug}>
            <a href={`/parks/${p.slug}/`}>
              <strong>{p.name}</strong>
              <span className="meta">{p.dealCount} {p.dealCount === 1 ? "deal" : "deals"} · {p.states.join(", ")}</span>
            </a>
          </li>
        ))}
      </ul>
      <h2>All {parks.length} parks</h2>
      <ul className="park-index">
        {parks.map((p) => (
          <li key={p.slug}>
            <a href={`/parks/${p.slug}/`}>{p.name}</a>
            <span className="meta">{p.dealCount > 0 ? `${p.dealCount} deals` : "Coming"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
