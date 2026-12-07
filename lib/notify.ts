import type postgres from "postgres";
import { renderEmail } from "@/lib/email/templates";

type Sql = postgres.Sql | postgres.TransactionSql;

export type NotificationKind =
  | "merchant_application_received"
  | "admin_new_application"
  | "merchant_approved"
  | "merchant_rejected"
  | "deal_submitted_admin"
  | "deal_approved"
  | "deal_rejected";

export type Notification = { key: string; kind: NotificationKind; to: string; data: Record<string, unknown> };
export type Transport = (m: { to: string; subject: string; text: string }) => Promise<void>;

/** Queue an email in the same transaction as the change it reports. Returns false if the key was already queued. */
export async function enqueue(tx: Sql, n: Notification): Promise<boolean> {
  const rows = await tx`
    insert into notification (idempotency_key, kind, recipient, payload)
    values (${n.key}, ${n.kind}, ${n.to}, ${tx.json(n.data as postgres.JSONValue)})
    on conflict (idempotency_key) do nothing
    returning id`;
  return rows.length === 1;
}

/** Send queued emails. Each is claimed with a row lock, so two senders never send the same one. */
export async function sendPending(sql: postgres.Sql, transport: Transport, limit = 20): Promise<number> {
  let sent = 0;
  for (let i = 0; i < limit; i++) {
    const done = await sql.begin(async (tx) => {
      const [row] = await tx`
        select id, kind, recipient, payload from notification
        where sent_at is null order by created_at limit 1 for update skip locked`;
      if (!row) return null;
      const email = renderEmail(row.kind as NotificationKind, row.payload);
      try {
        await transport({ to: row.recipient, ...email });
      } catch {
        return "failed" as const;
      }
      await tx`update notification set sent_at = now() where id = ${row.id}`;
      return "sent" as const;
    });
    if (done === null) break;
    if (done === "sent") sent++;
    else break; // stop on a transport failure; the row stays queued for the next run
  }
  return sent;
}

/** Resend's HTTP API. */
export function resendTransport(apiKey: string, from: string): Transport {
  return async (m) => {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [m.to], subject: m.subject, text: m.text }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}`);
  };
}
