import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import TownDeals from "@/components/TownDeals";
import { TOWNS, dealsForTown, townById } from "@/lib/data";

export function generateStaticParams() {
  return TOWNS.map((t) => ({ slug: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = townById(slug);
  return t ? { title: `${t.name} deals`, description: `Discounts on lodging, dining, gear and tours in ${t.name}, ${t.state}, near Yellowstone's ${t.entrance}.` } : {};
}

export default async function TownPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = townById(slug);
  if (!t) notFound();
  return (
    <>
      <section>
        <div className="town-hero">
          <div className="sign-big">
            <h1>{t.name}</h1>
            <div className="sub">{t.state} · {t.entrance} of Yellowstone</div>
          </div>
          <dl className="facts">
            <div><dt>To entrance</dt><dd>{t.milesToEntrance}</dd></div>
            <div><dt>Elevation</dt><dd>{t.elevation}</dd></div>
            <div><dt>Highway</dt><dd>{t.highway}</dd></div>
          </dl>
        </div>
        <p className="town-intro">
          {t.intro} <br />
          <small>{t.season}. Check nps.gov for current road status.</small>
        </p>
      </section>
      {t.live ? (
        <TownDeals deals={dealsForTown(t.id)} townName={t.name} />
      ) : (
        <div className="empty">
          Deals in {t.name} are coming soon. Your pass will cover them at no extra cost when they open.
          <br />
          <Link href="/business">Own a business in {t.name}? List your deal now.</Link>
        </div>
      )}
    </>
  );
}
