import type { Metadata } from "next";
import CategoryRow from "@/components/deals/CategoryRow";
import DealGrid from "@/components/deals/DealGrid";
import EmailSignup from "@/components/EmailSignup";
import Photo from "@/components/media/Photo";
import { listCategories, listDeals, listFeaturedDeals, listLaunchParks, listTowns } from "@/lib/catalog/queries";
import { getSql } from "@/lib/db";
import { photoFor } from "@/lib/photos";

export const metadata: Metadata = {
  title: { absolute: "NationalParkDiscounts.com: deals on tours, activities and dining near Yellowstone and Grand Teton" },
  description: "Prepaid deals from local businesses in West Yellowstone, Gardiner, Cody, Jackson and Red Lodge. Buy before you go or on the road, then show your voucher.",
  alternates: { canonical: "/" },
  openGraph: { images: ["/photos/home-teton-trail-1200.webp"] },
};

export default async function Home() {
  const sql = getSql();
  const [parks, towns, categories, featured] = await Promise.all([
    listLaunchParks(sql),
    listTowns(sql),
    listCategories(sql),
    listFeaturedDeals(sql, 6),
  ]);
  const parkDeals = await Promise.all(parks.map((p) => listDeals(sql, { park: p.slug, sort: "relevance" }, 3)));
  const hero = photoFor("home-teton-trail");

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <Photo photoKey="home-teton-trail" eager caption={false} className="hero-photo" />
        <div className="hero-text wrap">
          <h1 id="hero-title">Do more around the park for less.</h1>
          <p>Prepaid deals on trail rides, rafting, wildlife tours and dinners from local businesses around Yellowstone and Grand Teton.</p>
        </div>
      </section>

      <div className="wrap">
        <form className="finder" action="/go/" method="get" role="search" aria-label="Find deals">
          <div>
            <label htmlFor="to">Where are you going?</label>
            <select id="to" name="to" defaultValue="">
              <option value="">Anywhere we cover</option>
              <optgroup label="National parks">
                {parks.map((p) => <option key={p.slug} value={`park:${p.slug}`}>{p.name}</option>)}
              </optgroup>
              <optgroup label="Gateway towns">
                {towns.map((t) => <option key={t.slug} value={`town:${t.slug}`}>{t.name}, {t.state}</option>)}
              </optgroup>
            </select>
          </div>
          <div>
            <label htmlFor="home-q">Looking for</label>
            <input id="home-q" name="q" type="search" placeholder="Horseback, rafting, dinner… (optional)" />
          </div>
          <button className="btn btn-primary" type="submit">Find deals</button>
        </form>
        <p className="credit">Cover: Teton Range, Grand Teton National Park. Photo: <a href={hero.source}>{hero.credit}</a> (public domain)</p>
        <CategoryRow categories={categories} base={(c) => `/deals/?category=${c}`} />
      </div>

      <section className="wrap section" aria-labelledby="featured-title">
        <header className="section-head">
          <h2 id="featured-title">Deals worth planning around</h2>
          <p className="dek">Real regular prices, the business&rsquo;s own fine print, and a voucher on your phone.</p>
        </header>
        <DealGrid deals={featured} />
        <p style={{ marginTop: "2.5rem" }}><a className="btn btn-outline" href="/deals/">See all deals</a></p>
      </section>

      <section className="wrap section" aria-labelledby="parks-title">
        <header className="section-head">
          <h2 id="parks-title">Yellowstone and Grand Teton</h2>
          <p className="dek">Two parks, one long valley between them, and five gateway towns to base yourself in.</p>
        </header>
        {parks.map((park, i) => (
          <article key={park.slug} className={i % 2 ? "feature flip" : "feature"}>
            <div className="feature-photo">
              <Photo photoKey={park.heroPhoto ?? park.slug} sizes="(min-width: 900px) 58vw, 100vw" />
            </div>
            <div className="feature-text">
              <p className="meta">{park.states.join(", ")} · {park.dealCount} deals</p>
              <h3><a href={`/parks/${park.slug}/`}>{park.name}</a></h3>
              <p>{park.intro ?? park.blurb}</p>
              <ul className="category-row" aria-label={`Popular near ${park.name}`} style={{ marginTop: "1rem" }}>
                {Array.from(new Set(parkDeals[i].map((d) => d.categorySlug))).map((slug) => {
                  const c = categories.find((x) => x.slug === slug)!;
                  return <li key={slug}><a href={`/parks/${park.slug}/${slug}/`}>{c.name}</a></li>;
                })}
              </ul>
              <p style={{ marginTop: "1.5rem" }}><a className="more" href={`/parks/${park.slug}/`}>All deals near {park.name}</a></p>
            </div>
          </article>
        ))}
        <h3>Gateway towns</h3>
        <ul className="towns-strip">
          {towns.map((t) => (
            <li key={t.slug}>
              <a href={`/towns/${t.slug}/`}>
                <strong>{t.name}, {t.state}</strong>
                <span className="meta">{t.parks[0]?.entrance} · {t.dealCount} deals</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section" aria-labelledby="how-title">
        <h2 id="how-title">How it works</h2>
        <ol className="steps" style={{ marginTop: "2rem" }}>
          <li>
            <h3>Buy the deal</h3>
            <p>Pick an option and pay on our site, before your trip or on the road. No membership, no app.</p>
          </li>
          <li>
            <h3>Book if needed</h3>
            <p>Tours and rides that need a time slot say so up front. Call the business with your voucher code.</p>
          </li>
          <li>
            <h3>Show your voucher</h3>
            <p>Staff scan the code on your phone or printout. Each voucher works once, at that business.</p>
          </li>
        </ol>
      </section>

      <div className="wrap">
        <EmailSignup parks={parks.map((p) => ({ slug: p.slug, name: p.name }))} towns={towns.map((t) => ({ slug: t.slug, name: `${t.name}, ${t.state}` }))} />
      </div>

      <section className="wrap closing">
        <div>
          <h2>Run a business near a park?</h2>
          <p>List deals for free. You&rsquo;re paid weekly for redeemed vouchers, less a 15% commission and card fees.</p>
          <a className="btn btn-outline" href="/for-businesses/">How it works for businesses</a>
        </div>
        <div>
          <h2>Still planning?</h2>
          <p>Trip guides on NationalParkBlogs.com, and summer camps near the parks on NationalParkSummerCamp.com.</p>
          <a className="btn btn-outline" href="https://www.nationalparkblogs.com/">Read the guides</a>
        </div>
      </section>
    </>
  );
}
