import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { getActor } from "@/lib/auth/current";
import { getSql } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";
import { connectFromEnv } from "./connect";
import { refreshPayoutStatus, startOnboarding } from "./onboarding";

const back = (req: NextRequest, q: string) => NextResponse.redirect(new URL(`/business/?payouts=${q}`, req.nextUrl.origin), 303);

/** Send the business owner to Stripe's hosted onboarding (creating their account the first time). */
export async function goToStripe(req: NextRequest): Promise<NextResponse> {
  const actor = await getActor();
  if (!actor) return NextResponse.redirect(new URL("/sign-in/?next=/business/", req.nextUrl.origin), 303);
  const merchantId = actor.memberships[0]?.merchantId;
  const provider = connectFromEnv();
  if (!merchantId) return back(req, "no-business");
  if (!provider) return back(req, "unavailable");
  try {
    const url = await startOnboarding(getSql(), provider, actor, merchantId, SITE_URL);
    return NextResponse.redirect(url, 303);
  } catch (e) {
    console.error("stripe onboarding failed", e);
    return back(req, e instanceof Error && e.name === "Forbidden" ? "owner-only" : "error");
  }
}

/** Back from Stripe: re-check the account's status. */
export async function returnFromStripe(req: NextRequest): Promise<NextResponse> {
  const actor = await getActor();
  const merchantId = actor?.memberships[0]?.merchantId;
  const provider = connectFromEnv();
  if (actor && merchantId && provider) {
    try { await refreshPayoutStatus(getSql(), provider, merchantId); } catch (e) { console.error("stripe status check failed", e); }
  }
  return back(req, "returned");
}
