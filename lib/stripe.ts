import Stripe from "stripe";
import type { PassId } from "./data";

export function stripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  return key ? new Stripe(key) : null;
}

export function priceFor(passId: PassId): string | undefined {
  return passId === "3-day" ? process.env.STRIPE_PRICE_3_DAY : process.env.STRIPE_PRICE_7_DAY;
}

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
