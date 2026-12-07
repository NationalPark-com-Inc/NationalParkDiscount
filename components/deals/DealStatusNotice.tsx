import type { Availability } from "@/lib/catalog/types";
import { formatInstant } from "@/lib/format";

/** A clear explanation at the top of a deal that can't be bought right now. */
export default function DealStatusNotice({ availability, saleStartsAt }: { availability: Availability; saleStartsAt: Date }) {
  if (availability === "available") return null;
  const text: Record<Exclude<Availability, "available">, [string, string]> = {
    ended: ["This deal has ended", "It can no longer be bought. Vouchers already bought stay valid on their terms."],
    paused: ["This deal isn’t on sale right now", "The business has paused new sales. Vouchers already bought stay valid."],
    sold_out: ["This deal has sold out", "Every voucher the business offered has been bought."],
    upcoming: ["This deal isn’t on sale yet", `It goes on sale ${formatInstant(saleStartsAt)}.`],
  };
  const [title, body] = text[availability];
  return (
    <div className="notice alert" role="status" style={{ marginBottom: "1.5rem" }}>
      <strong>{title}</strong>
      {body} <a href="/deals/">See deals on sale now</a>.
    </div>
  );
}
