"use client";

import { useEffect, useState } from "react";
import { getPass, type StoredPass } from "@/lib/pass-client";

export function usePass(): { pass: StoredPass | null; ready: boolean } {
  const [pass, setPassState] = useState<StoredPass | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setPassState(getPass());
    sync();
    setReady(true);
    window.addEventListener("npd-pass-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("npd-pass-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return { pass, ready };
}
