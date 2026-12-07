import type { Metadata, Viewport } from "next";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/schibsted-grotesk/index.css";
import "./globals.css";
import SiteFooter from "@/components/site/SiteFooter";
import SampleBanner from "@/components/site/SampleBanner";
import { getSql } from "@/lib/db";
import { hasLiveSampleDeals } from "@/lib/catalog/queries";
import { SITE_URL } from "@/lib/seo";

// Every page reads live deals and inventory from the database.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NationalParkDiscounts.com: deals near Yellowstone and Grand Teton", template: "%s · NationalParkDiscounts.com" },
  description: "Prepaid deals on tours, trail rides, rafting, dining and rentals from local businesses in the towns around Yellowstone and Grand Teton.",
  openGraph: { siteName: "NationalParkDiscounts.com", type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const samples = await hasLiveSampleDeals(getSql());
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {samples && <SampleBanner />}
        <div style={{ position: "relative" }}>{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
