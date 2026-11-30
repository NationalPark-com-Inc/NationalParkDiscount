import Link from "next/link";
import { LIVE_TOWNS } from "@/lib/data";
import PassChip from "./PassChip";

export default function Header() {
  return (
    <>
      <header className="site">
        <div className="wrap">
          <Link className="brand" href="/" aria-label="NationalParkDiscount.com home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-192.png" alt="NationalParkDiscount.com" width={80} height={80} style={{ display: "block", height: 80, width: 80 }} />
          </Link>
          <nav className="top" aria-label="Main">
            {LIVE_TOWNS.map((t) => (
              <Link key={t.id} href={`/towns/${t.id}`}>
                {t.name}
              </Link>
            ))}
            <Link href="/deals">All deals</Link>
            <Link href="/saved" aria-label="Saved deals">♥ Saved</Link>
            <Link className="cta" href="/business">
              List your business
            </Link>
          </nav>
          <PassChip />
        </div>
      </header>
    </>
  );
}
