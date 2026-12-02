"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate, setPass, type StoredPass } from "@/lib/pass-client";

export default function PassSuccess({ sessionId }: { sessionId: string }) {
  const [pass, setLocal] = useState<StoredPass | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setError("We couldn't find your payment. If you were charged, contact us with your receipt.");
      return;
    }
    fetch(`/api/checkout?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((data: StoredPass & { error?: string }) => {
        if (data.error) return setError(data.error);
        setPass(data);
        setLocal(data);
      })
      .catch(() => setError("We couldn't confirm your pass. Refresh this page to try again."));
  }, [sessionId]);

  return (
    <section className="panel" style={{ maxWidth: 560 }}>
      {pass ? (
        <>
          <h1 style={{ fontSize: 28 }}>Your pass is ready</h1>
          <p style={{ margin: 0 }}>
            {pass.name} · {pass.plan} · valid until {formatDate(pass.until)}
          </p>
          <p style={{ margin: 0, color: "var(--muted)" }}>It&apos;s saved on this phone, so it opens even without signal.</p>
          <Link className="btn" href="/">Find deals</Link>
        </>
      ) : error ? (
        <p className="err">{error}</p>
      ) : (
        <p>Confirming your payment…</p>
      )}
    </section>
  );
}
