import "server-only";
import { requireActor } from "@/lib/auth/current";
import type { Actor } from "@/lib/auth/access";
import { getSql } from "@/lib/db";

export type BusinessContext = { actor: Actor; merchant: { id: string; name: string; status: string; payoutStatus: string; slug: string } | null };

/** The signed-in person and the business they manage (their first; most people have one). */
export async function businessContext(path: string): Promise<BusinessContext> {
  const actor = await requireActor(path);
  const first = actor.memberships[0];
  if (!first) return { actor, merchant: null };
  const [m] = await getSql()`select id, name, status, payout_status, slug from merchant where id = ${first.merchantId}`;
  return { actor, merchant: m ? { id: m.id, name: m.name, status: m.status, payoutStatus: m.payout_status, slug: m.slug } : null };
}
