import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import RedeemPanel from "@/components/RedeemPanel";
import DealCard from "@/components/DealCard";
import { DEALS, dealById, dealsForTown, townById } from "@/lib/data";

export function generateStaticParams() {
  return DEALS.map((d) => ({ id: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = dealById(id);
  return d ? { title: `${d.title} · ${d.business}` } : {};
}

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const deal = dealById(id);
  if (!deal) notFound();
  const town = townById(deal.town)!;
  const related = dealsForTown(town.id).filter((d) => d.id !== deal.id).slice(0, 3);
  return (
    <>
      <section className="deal-detail">
        <div style={{ display: "grid", gap: 12 }}>
          <div className="eyebrow">
            <Link href={`/towns/${town.id}`}>{town.name}</Link> · {deal.category}
          </div>
          <h1 style={{ fontSize: "clamp(28px, 4.5vw, 42px)", fontWeight: 850, fontStretch: "85%" }}>{deal.title}</h1>
          <div className="biz" style={{ fontSize: 17 }}>
            {deal.business}
            {deal.sample && <span className="sample">Sample</span>}
          </div>
          <div><span className="badge" style={{ fontSize: 26 }}>{deal.badge}</span></div>
          <h2 style={{ fontSize: 20, marginTop: 12 }}>Terms</h2>
          <ul className="terms-list">
            <li>{deal.terms}</li>
            {deal.maxDiscount && <li>Maximum discount: {deal.maxDiscount}</li>}
            {deal.blackout && <li>Blackout dates: {deal.blackout}</li>}
            <li>One redemption per pass. The coupon is good for 24 hours after you tap Redeem.</li>
          </ul>
        </div>
        <RedeemPanel dealId={deal.id} title={deal.title} business={deal.business} terms={deal.terms} />
      </section>
      {related.length > 0 && (
        <section>
          <div className="section-head"><h2>More in {town.name}</h2></div>
          <div className="deals">
            {related.map((d) => (
              <DealCard key={d.id} deal={d} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
