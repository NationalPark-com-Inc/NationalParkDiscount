import type { NotificationKind } from "@/lib/notify";

type Data = Record<string, unknown>;
const s = (v: unknown, fallback = "") => (v == null ? fallback : String(v));

const SIGN_OFF = "\n\nNationalParkDiscounts.com";

/** Plain-text transactional emails. Keep them short and factual. */
export function renderEmail(kind: NotificationKind, d: Data): { subject: string; text: string } {
  const biz = s(d.businessName, "your business");
  const deal = s(d.dealTitle, "your deal");
  const url = d.url ? `\n\n${s(d.url)}` : "";
  switch (kind) {
    case "merchant_application_received":
      return {
        subject: "We received your application",
        text: `Thanks for applying to list ${biz} on NationalParkDiscounts.com. We review every business before it goes live and will email you within a few business days. You can sign in with this email address to start setting up payouts and drafting your first deal.${url}${SIGN_OFF}`,
      };
    case "admin_new_application":
      return { subject: `New business application: ${biz}`, text: `${biz} applied to list deals. Review it in the admin area.${url}${SIGN_OFF}` };
    case "merchant_approved":
      return {
        subject: `${biz} is approved`,
        text: `${biz} is approved to sell on NationalParkDiscounts.com. Next: connect payouts and submit your first deal for review.${url}${SIGN_OFF}`,
      };
    case "merchant_rejected":
      return {
        subject: `About your application for ${biz}`,
        text: `We can't list ${biz} right now. Reason: ${s(d.reason, "not given")}. Reply to this email if you have questions.${SIGN_OFF}`,
      };
    case "deal_submitted_admin":
      return { subject: `Deal to review: ${deal}`, text: `${biz} submitted "${deal}" for review.${url}${SIGN_OFF}` };
    case "deal_approved":
      return { subject: `Your deal is live: ${deal}`, text: `"${deal}" from ${biz} is approved and on sale now.${url}${SIGN_OFF}` };
    case "deal_rejected":
      return {
        subject: `Changes needed: ${deal}`,
        text: `"${deal}" needs changes before it can go on sale. Reason: ${s(d.reason, "not given")}. Edit the deal and submit it again.${url}${SIGN_OFF}`,
      };
  }
}
