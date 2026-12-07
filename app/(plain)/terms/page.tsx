import type { Metadata } from "next";
import DraftPolicy from "@/components/site/DraftPolicy";

export const metadata: Metadata = { title: "Terms of sale (draft)", robots: { index: false, follow: true } };

export default function Terms() {
  return (
    <DraftPolicy title="Terms of sale">
      <p>These terms will cover buying vouchers, how vouchers work, valid dates and what happens after them, refunds, and our role as the seller of vouchers for independent local businesses.</p>
    </DraftPolicy>
  );
}
