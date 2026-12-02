"use client";

import Link from "next/link";
import { usePass } from "./usePass";

export default function PassChip() {
  const { pass } = usePass();
  return (
    <Link href="/pass" className={`pass-chip${pass ? " on" : ""}`} style={{ textDecoration: "none" }}>
      {pass ? "Pass active ✓" : "Get a pass"}
    </Link>
  );
}
