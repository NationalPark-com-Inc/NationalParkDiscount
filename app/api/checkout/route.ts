import { NextResponse } from "next/server";
import { PASSES, type PassId } from "@/lib/data";
import { priceFor, siteUrl, stripeClient } from "@/lib/stripe";

const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

// Start a pass purchase. Without Stripe keys the site runs in demo mode and
// the browser creates a free demo pass instead.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { passId?: string; name?: string; email?: string } | null;
  const pass = PASSES.find((p) => p.id === body?.passId);
  const name = body?.name?.trim();
  const email = body?.email?.trim();
  if (!pass || !name || !email || !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Choose a pass and enter your name and a valid email." }, { status: 400 });
  }

  const stripe = stripeClient();
  const price = priceFor(pass.id as PassId);
  if (!stripe || !price) return NextResponse.json({ demo: true });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price, quantity: 1 }],
    customer_email: email,
    metadata: { passId: pass.id, name },
    success_url: `${siteUrl()}/pass/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl()}/pass`,
  });
  return NextResponse.json({ url: session.url });
}

// Confirm a finished Stripe payment and return the pass to store on the phone.
export async function GET(req: Request) {
  const sessionId = new URL(req.url).searchParams.get("session_id");
  const stripe = stripeClient();
  if (!sessionId || !stripe) return NextResponse.json({ error: "Missing payment session." }, { status: 400 });

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") {
    return NextResponse.json({ error: "This payment is not complete yet." }, { status: 402 });
  }
  const pass = PASSES.find((p) => p.id === session.metadata?.passId);
  if (!pass) return NextResponse.json({ error: "Unknown pass." }, { status: 400 });

  // TODO(supabase): save the pass with the customer's email so it can be restored on another phone.
  return NextResponse.json({
    name: session.metadata?.name ?? "Traveler",
    plan: pass.name,
    email: session.customer_details?.email ?? undefined,
    until: new Date(session.created * 1000 + pass.days * DAY_MS).toISOString(),
  });
}
