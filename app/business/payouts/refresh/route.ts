import type { NextRequest } from "next/server";
import { goToStripe } from "@/lib/payments/routes";

// Stripe sends people here when an onboarding link has expired; make a fresh one.
export const GET = (req: NextRequest) => goToStripe(req);
