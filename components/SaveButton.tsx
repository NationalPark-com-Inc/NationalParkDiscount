"use client";

import { useEffect, useState } from "react";
import { getSaved, toggleSaved } from "@/lib/pass-client";

export default function SaveButton({ dealId }: { dealId: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const sync = () => setSaved(getSaved().includes(dealId));
    sync();
    window.addEventListener("npd-pass-change", sync);
    return () => window.removeEventListener("npd-pass-change", sync);
  }, [dealId]);
  return (
    <button
      type="button"
      className="save-btn"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved deals" : "Save this deal"}
      title={saved ? "Saved" : "Save for later"}
      onClick={() => setSaved(toggleSaved(dealId))}
    >
      {saved ? "♥" : "♡"}
    </button>
  );
}
