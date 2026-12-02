import Link from "next/link";
import DealCard from "@/components/DealCard";
import TownMap from "@/components/TownMap";
import { DEALS, LIVE_TOWNS, TOWNS, featuredDeals } from "@/lib/data";

export default function Home() {
  const towns = [...TOWNS].sort((a, b) => Number(b.live) - Number(a.live));
  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">
            Yellowstone · {LIVE_TOWNS.length} towns at launch, {TOWNS.length - LIVE_TOWNS.length} more coming
          </div>
          <h1>
            Save where you <em>stay, eat and gear up</em> outside Yellowstone
          </h1>
          <p className="lede">
            Local businesses in the towns at the park&apos;s gates post their own discounts here. Browse every deal for
            free. Get a pass when you&apos;re ready to use them, and show your phone at the counter.
          </p>
          <form action="/deals" className="search-bar" role="search" style={{ marginBottom: 16, gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "end" }}>
            <label htmlFor="home-q">
              Search deals
              <input id="home-q" name="q" type="search" placeholder="Rafting, breakfast, cabins…" />
            </label>
            <button className="btn" type="submit">Search</button>
          </form>
          <div className="actions">
            <Link className="btn sulfur" href="/pass">Get a traveler pass</Link>
            <Link className="btn" href={`/towns/${LIVE_TOWNS[0].id}`}>Browse deals by town</Link>
            <Link className="btn ghost" href="/business">List your business</Link>
          </div>
        </div>
        <TownMap />
      </section>

      <section>
        <div className="section-head">
          <h2>Choose your gateway</h2>
          <span className="eyebrow">Which entrance are you using?</span>
        </div>
        <div className="towns">
          {towns.map((t) => (
            <Link key={t.id} className={`town-sign${t.live ? "" : " soon"}`} href={`/towns/${t.id}`}>
              <h3>{t.name}</h3>
              <div className="meta">{t.state} · {t.entrance}</div>
              <div className="meta">{t.milesToEntrance} · {t.highway}</div>
              <div className="count">
                {t.live ? `${DEALS.filter((x) => x.town === t.id).length} deals →` : "Coming soon"}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="section-head">
          <h2>Featured deals</h2>
          <Link href="/business" className="eyebrow">Businesses: feature your deal</Link>
        </div>
        <div className="deals">
          {featuredDeals().map((d) => (
            <DealCard key={d.id} deal={d} showTown />
          ))}
        </div>
      </section>

      <section>
        <div className="section-head"><h2>How it works</h2></div>
        <div className="steps">
          <div className="step"><h3>Browse for free</h3><p>See every deal in every gateway town before you pay anything.</p></div>
          <div className="step"><h3>Get a pass</h3><p>A 3-day or 7-day pass unlocks every deal for your trip.</p></div>
          <div className="step"><h3>Show your screen</h3><p>Tap Redeem at the counter. The coupon shows a redemption ID and a live clock, and works without cell signal.</p></div>
        </div>
      </section>
    </>
  );
}
