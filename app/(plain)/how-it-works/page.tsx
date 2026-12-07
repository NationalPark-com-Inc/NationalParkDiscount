import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How it works",
  description: "Buy a deal, book with the business if needed, and show your voucher. How NationalParkDiscounts.com works and how we make money.",
  alternates: { canonical: "/how-it-works/" },
};

export default function HowItWorks() {
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <h1>How it works</h1>
        <p className="dek">Prepaid deals from local businesses around the parks: you pay us, the business provides the experience.</p>
        <h2>1. Buy a deal</h2>
        <p>Choose an option and quantity and pay on our site. You get one voucher per item by email, and in My vouchers. There&rsquo;s no membership and no app.</p>
        <h2>2. Book if the deal says so</h2>
        <p>Tours, rides and trips with time slots say &ldquo;Book ahead with the business&rdquo; before you buy. Call or email them with your voucher code to choose a time. Booking doesn&rsquo;t use up your voucher.</p>
        <h2>3. Show your voucher</h2>
        <p>On your phone or printed. Staff scan the QR code or type the code. Each voucher works once, at the business named on it, during the dates shown.</p>
        <h2>If a voucher expires</h2>
        <p>The discount ends on the voucher&rsquo;s last valid date. Each voucher explains what you can still do with the amount you paid; see <a href="/help/">Help</a>.</p>
        <h2>How we make money</h2>
        <p>Businesses pay us a commission on each redeemed voucher. You pay the deal price shown, and the regular prices we show are the business&rsquo;s real prices.</p>
        <p>NationalParkDiscounts.com is not affiliated with or endorsed by the National Park Service. Park entrance fees aren&rsquo;t included unless a deal says so.</p>
      </div>
    </div>
  );
}
