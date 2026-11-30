import type { Metadata } from "next";
import { Archivo, Public_Sans, IBM_Plex_Mono } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", axes: ["wdth"] });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public-sans" });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: "500", variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: { default: "NationalParkDiscount.com · Yellowstone gateway deals", template: "%s · NationalParkDiscount.com" },
  description:
    "Discounts on lodging, dining, gear and tours in the towns at Yellowstone's gates. One pass, show your phone at the counter.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${publicSans.variable} ${plexMono.variable}`}>
      <body>
        {process.env.NEXT_PUBLIC_SHOW_SAMPLE_BANNER !== "false" && (
          <div className="proto">
            <div className="wrap">
              <strong>Preview.</strong> Businesses and offers marked Sample are placeholders, not real deals.
            </div>
          </div>
        )}
        <Header />
        <main className="wrap">{children}</main>
        <footer>
          <div className="wrap">
            <span>NationalParkDiscount.com · Yellowstone gateway communities</span>
            <span className="disclaimer">
              Not affiliated with or endorsed by the National Park Service. Distances are approximate.
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
