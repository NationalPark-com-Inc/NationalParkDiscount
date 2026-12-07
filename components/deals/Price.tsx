import { formatCents, savings } from "@/lib/money";

type Props = { dealCents: number; regularCents: number; from?: boolean };

/** Deal price, the struck-through regular price and the true saving (percent rounded down). */
export default function Price({ dealCents, regularCents, from = false }: Props) {
  const s = savings(regularCents, dealCents);
  return (
    <p className="price">
      {from && <span className="from">From</span>}
      <span className="now">{formatCents(dealCents)}</span>
      {s.cents > 0 && (
        <>
          <span className="was"><span className="visually-hidden">Regular price </span>{formatCents(regularCents)}</span>
          <span className="save">{`Save ${s.percent}%`}</span>
        </>
      )}
    </p>
  );
}
