import type { Metadata } from "next";
import DraftPolicy from "@/components/site/DraftPolicy";

export const metadata: Metadata = { title: "Privacy (draft)", robots: { index: false, follow: true } };

export default function Privacy() {
  return (
    <DraftPolicy title="Privacy">
      <p>We collect only what we need to sell and deliver vouchers and, if you sign up, to email you about new deals. Card details are handled by our payment processor, Stripe; we never see or store them. Businesses receive only what they need to provide your purchase.</p>
    </DraftPolicy>
  );
}
