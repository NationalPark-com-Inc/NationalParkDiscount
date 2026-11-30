import type { Metadata } from "next";
import Link from "next/link";
import BusinessOffers, { type Offer } from "@/components/BusinessOffers";

export const metadata: Metadata = { title: "Business dashboard" };

// Sample numbers for the demo. TODO(supabase): load the signed-in business,
// its deals, and counts from deal_views, saves and redemptions.
const BUSINESS = { name: "Sample Lodgepole Motor Inn", town: "West Yellowstone, MT", category: "Lodging" };

const STATS = [
  { label: "Live offers", value: 2, note: "1 in review" },
  { label: "Views this month", value: 412, delta: 18 },
  { label: "Saves this month", value: 57, delta: 9 },
  { label: "Redemptions this month", value: 23, delta: -4 },
];

const OFFERS: Offer[] = [
  { id: "wy-lodgepole", title: "15% off two or more nights", from: "May 1, 2027", to: "Sep 30, 2027", status: "live", featured: "Featured until Jun 15", views: 318, saves: 44, redeemed: 19 },
  { id: "o2", title: "Free late checkout", from: "May 1, 2027", to: "Oct 31, 2027", status: "live", views: 94, saves: 13, redeemed: 4 },
  { id: "o3", title: "Fourth night free in October", from: "Oct 1, 2027", to: "Oct 31, 2027", status: "review", views: 0, saves: 0, redeemed: 0 },
  { id: "o4", title: "Spring opening 20% off", from: "Apr 15, 2027", to: "Apr 30, 2027", status: "expired", views: 210, saves: 31, redeemed: 12 },
];

export default function DashboardPage() {
  return (
    <>
      <p className="guess">Demo dashboard with sample numbers. Business sign-in turns on when the database is connected.</p>
      <section className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <div className="eyebrow">{BUSINESS.category} · {BUSINESS.town}</div>
          <h1 style={{ fontSize: "clamp(28px,4.5vw,40px)", fontWeight: 850, fontStretch: "85%" }}>{BUSINESS.name}</h1>
        </div>
        <Link className="btn sulfur" href="/business">+ Create new offer</Link>
      </section>

      <section className="stats" aria-label="This month">
        {STATS.map((s) => (
          <div key={s.label} className="stat">
            <span className="eyebrow">{s.label}</span>
            <span className="n">{s.value.toLocaleString()}</span>
            {"delta" in s && s.delta !== undefined ? (
              <span className={`delta ${s.delta >= 0 ? "up" : "down"}`}>
                {s.delta >= 0 ? "▲" : "▼"} {Math.abs(s.delta)}% from last month
              </span>
            ) : (
              <span className="delta">{s.note}</span>
            )}
          </div>
        ))}
      </section>

      <section style={{ display: "grid", gap: 12 }}>
        <div className="section-head" style={{ marginBottom: 0 }}>
          <h2>Your offers</h2>
          <span className="eyebrow">Redemptions count when staff tap “Mark as used”</span>
        </div>
        <BusinessOffers initial={OFFERS} />
      </section>

      <section className="panel" style={{ maxWidth: 640 }}>
        <h2 style={{ fontSize: 20 }}>Get more visitors</h2>
        <p style={{ margin: 0 }}>
          Featured offers show first on your town page and on the home page. $10 a week, $18 for two weeks or $34 a month.
        </p>
        <Link className="btn" href="/business">Feature an offer</Link>
      </section>
    </>
  );
}
