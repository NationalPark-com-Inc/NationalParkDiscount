import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { getSql } from "@/lib/db";
import { connectFromEnv } from "@/lib/payments/connect";
import { merchantForAccount, refreshPayoutStatus } from "@/lib/payments/onboarding";

// Stripe event destination for connected-account changes (thin events). Verifies the signature,
// handles each event once, and re-reads the account's transfer capability from Stripe.
export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_CONNECT_WEBHOOK_SECRET;
  const key = process.env.STRIPE_SECRET_KEY;
  const provider = connectFromEnv();
  if (!secret || !key || !provider) return NextResponse.json({ error: "not configured" }, { status: 503 });

  const raw = await req.text();
  let note: { id: string; type: string; related_object?: { id?: string } | null };
  try {
    note = new Stripe(key).parseEventNotification(raw, req.headers.get("stripe-signature") ?? "", secret) as unknown as typeof note;
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  const sql = getSql();
  const fresh = await sql`insert into stripe_event (id, type) values (${note.id}, ${note.type}) on conflict (id) do nothing returning id`;
  if (fresh.length === 0) return NextResponse.json({ ok: true, duplicate: true });

  const accountId = note.related_object?.id;
  if (note.type.startsWith("v2.core.account") && accountId) {
    const merchantId = await merchantForAccount(sql, accountId);
    if (merchantId) await refreshPayoutStatus(sql, provider, merchantId);
  }
  await sql`update stripe_event set processed_at = now() where id = ${note.id}`;
  return NextResponse.json({ ok: true });
}
