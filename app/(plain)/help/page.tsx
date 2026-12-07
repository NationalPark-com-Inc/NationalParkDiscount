import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about buying deals, booking, vouchers, refunds and expiration on NationalParkDiscounts.com.",
  alternates: { canonical: "/help/" },
};

const QA: [string, string][] = [
  ["Where are my vouchers?", "In the confirmation email, and in My vouchers when you sign in with the same email address."],
  ["Do I need to book?", "Only if the deal says “Book ahead with the business”. Contact them with your voucher code. Booking doesn’t use your voucher."],
  ["Can I give a voucher to someone else?", "Yes. Forward the email or show them the voucher. Whoever brings it can use it once."],
  ["What if the business can’t fit me in?", "If a business can’t offer reasonable availability during the voucher’s valid dates, contact us and we’ll refund you."],
  ["What happens when my voucher expires?", "The discount ends on the voucher’s last valid date. Each voucher will explain what you can still do with the amount you paid."],
  ["Can I get a refund?", "Our refund policy will be published here before checkout opens."],
];

export default function Help() {
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <h1>Help</h1>
        {QA.map(([q, a]) => (
          <section key={q}>
            <h2>{q}</h2>
            <p>{a}</p>
          </section>
        ))}
        <h2>Still stuck?</h2>
        <p>Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with your voucher code.</p>
      </div>
    </div>
  );
}
