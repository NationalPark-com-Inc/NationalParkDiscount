import Link from "next/link";
import { townById, type TownId } from "@/lib/data";

// Rough schematic, not to scale: x = (lon + 111.4) * 120, y = (45.4 - lat) * 170
const PLACES: { id: TownId; x: number; y: number; anchor: "start" | "middle" | "end"; dy: number; gate: [number, number] }[] = [
  { id: "west-yellowstone", x: 22, y: 126, anchor: "end", dy: 4, gate: [32, 126] },
  { id: "gardiner", x: 83, y: 44, anchor: "middle", dy: -10, gate: [85, 51] },
  { id: "red-lodge", x: 258, y: 36, anchor: "middle", dy: -10, gate: [186, 68] },
  { id: "cody", x: 281, y: 148, anchor: "middle", dy: 18, gate: [186, 155] },
  { id: "jackson", x: 77, y: 326, anchor: "middle", dy: 18, gate: [88, 214] },
  { id: "cooke-city", x: 204, y: 80, anchor: "start", dy: 4, gate: [186, 68] },
  { id: "island-park", x: 10, y: 172, anchor: "end", dy: 4, gate: [32, 126] },
];

export default function TownMap() {
  return (
    <figure className="map" style={{ margin: 0 }}>
      <svg viewBox="-100 10 420 340" role="img" aria-label="Schematic map of Yellowstone and its gateway towns">
        <rect x="32" y="51" width="154" height="163" rx="14" fill="color-mix(in srgb, var(--pine) 16%, var(--surface))" stroke="var(--pine)" strokeWidth="1.5" />
        <ellipse cx="128" cy="160" rx="20" ry="16" fill="color-mix(in srgb, var(--spring) 35%, var(--surface))" />
        <text x="109" y="104" textAnchor="middle" fontWeight="800" fontSize="13" fill="var(--pine)" letterSpacing="1" style={{ fontFamily: "var(--font-display)" }}>
          YELLOWSTONE
        </text>
        <rect x="60" y="222" width="48" height="84" rx="8" fill="color-mix(in srgb, var(--pine) 9%, var(--surface))" stroke="var(--pine)" strokeDasharray="3 3" />
        <text x="84" y="268" textAnchor="middle" fontSize="8" fill="var(--muted)" style={{ fontFamily: "var(--font-mono)" }}>
          TETON
        </text>
        {PLACES.map((p) => (
          <line key={`r-${p.id}`} x1={p.gate[0]} y1={p.gate[1]} x2={p.x} y2={p.y} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="4 3" />
        ))}
        {[[32, 126], [85, 51], [186, 68], [186, 155], [88, 214]].map(([x, y]) => (
          <rect key={`g-${x}-${y}`} x={x - 3} y={y - 3} width="6" height="6" fill="var(--pine)" />
        ))}
        {PLACES.map((p) => {
          const t = townById(p.id)!;
          const tx = p.anchor === "end" ? p.x - 8 : p.anchor === "start" ? p.x + 8 : p.x;
          return (
            <Link key={p.id} href={`/towns/${p.id}`}>
              <circle cx={p.x} cy={p.y} r="6" fill={t.live ? "var(--sulfur)" : "var(--line)"} stroke="var(--surface)" strokeWidth="2" />
              <text x={tx} y={p.y + p.dy} textAnchor={p.anchor} fontWeight="700" fontSize="12" fill={t.live ? "var(--ink)" : "var(--muted)"} style={{ fontFamily: "var(--font-display)" }}>
                {t.name}
              </text>
            </Link>
          );
        })}
      </svg>
      <figcaption>Squares are park entrances. Gray towns are coming soon. Not to scale.</figcaption>
    </figure>
  );
}
