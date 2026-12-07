import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your business", robots: { index: false, follow: false } };

export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return <div className="wrap listing-head">{children}</div>;
}
