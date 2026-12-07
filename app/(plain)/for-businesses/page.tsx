import type { Metadata } from "next";
import { CARD_FEE_TEXT, COMMISSION_PERCENT, CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "List your deals for free",
  description: `Sell prepaid deals to travelers headed to Yellowstone and Grand Teton. No fees to join; ${COMMISSION_PERCENT}% commission on redeemed vouchers, paid weekly.`,
  alternates: { canonical: "/for-businesses/" },
};

export default function ForBusinesses() {
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <p className="eyebrow">For businesses</p>
        <h1>Reach travelers before they reach town</h1>
        <p className="dek">
          Travelers plan Yellowstone and Grand Teton trips weeks ahead. NationalParkDiscounts.com puts your trail rides, tours,
          rentals and dining in front of them, with prepaid vouchers they bring to your counter.
        </p>

        <h2>What it costs</h2>
        <ul>
          <li><strong>Nothing to join.</strong> No setup, listing, monthly or advertising fees.</li>
          <li><strong>{COMMISSION_PERCENT}% commission</strong> on the price the customer paid, only for vouchers that are redeemed.</li>
          <li><strong>Card processing</strong> at cost, currently {CARD_FEE_TEXT}, deducted from your payout.</li>
          <li><strong>Paid weekly</strong> by bank transfer for the vouchers you redeemed the week before.</li>
        </ul>
        <p>
          Example: four 2-hour rides at a deal price of $89 is a $356 order. After the {COMMISSION_PERCENT}% commission ($53.40) and
          card processing ($10.62), you receive $291.98 as the rides are redeemed.
        </p>

        <h2>How it works</h2>
        <ol>
          <li>Tell us about your business. We approve every business and every deal before it goes live.</li>
          <li>Set your deal: options, real regular prices, how many you can take, and your fine print.</li>
          <li>Customers buy on our site and get a voucher. If your service needs a booking, they call you to schedule.</li>
          <li>Staff scan the voucher&rsquo;s QR code with a phone, or type its code, in your free merchant portal. No app or card reader.</li>
          <li>You&rsquo;re paid weekly for redeemed vouchers through Stripe.</li>
        </ol>

        <h2>Who we&rsquo;re looking for</h2>
        <p>
          Outfitters, guides, tour companies, restaurants, attractions, shops and rental businesses in West Yellowstone, Gardiner,
          Cody, Jackson and Red Lodge. Guided services inside a park need the right National Park Service authorization.
        </p>

        <h2>Get started</h2>
        <p>
          <a className="btn btn-primary" href="/for-businesses/apply/">Apply to list your deals</a>
        </p>
        <p>
          Already applied? <a href="/sign-in/?next=/business/">Sign in</a>. Questions? Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </div>
    </div>
  );
}
