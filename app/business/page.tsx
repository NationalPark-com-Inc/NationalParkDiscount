import type { Metadata } from "next";
import Link from "next/link";
import BusinessForm from "@/components/BusinessForm";

export const metadata: Metadata = { title: "List your business" };

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ confirmed?: string }> }) {
  const { confirmed } = await searchParams;
  return (
    <>
      <section>
        <div className="eyebrow">For businesses</div>
        <h1 style={{ fontSize: "clamp(30px,5vw,46px)", fontWeight: 850, fontStretch: "80%", textTransform: "uppercase", marginTop: 6 }}>
          List your business discount
        </h1>
        <p className="town-intro">
          Reach visitors right before they enter the park. Standard listings are free. Featured spots ($10 a week, $18 for two
          weeks or $34 a month) go to the top of your town page and the home page. Visitors redeem by showing their pass screen,
          so there&apos;s nothing for your staff to scan.
        </p>
        <p className="town-intro" style={{ marginTop: 6 }}>
          Already listed? <Link href="/business/dashboard">See your dashboard</Link> for views, saves and redemptions.
        </p>
      </section>
      {confirmed ? (
        <div className="done">
          <h2 style={{ fontSize: 20 }}>Email confirmed</h2>
          <p>Thanks. We&apos;re reviewing your deal and will email you when it&apos;s live.</p>
        </div>
      ) : (
        <BusinessForm />
      )}
    </>
  );
}
