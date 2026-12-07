import type postgres from "postgres";
import { audit } from "@/lib/audit";
import { enqueue } from "@/lib/notify";
import { slugify } from "@/lib/slug";
import { validateApplication, type ApplicationInput } from "./validate";

type Result = { ok: true; merchantId: string } | { ok: false; errors: Record<string, string> };

/**
 * A business applies to sell. Creates the business (status "applied"), its location and an owner
 * invitation for the applicant's email, and queues the confirmation and admin alerts. The form's
 * key makes a double submit return the same business.
 */
export async function applyAsMerchant(sql: postgres.Sql, input: ApplicationInput, key: string, adminEmails: string[]): Promise<Result> {
  const [towns, cats] = await Promise.all([sql`select slug from town`, sql`select slug from category`]);
  const v = validateApplication(input, { towns: towns.map((r) => r.slug), categories: cats.map((r) => r.slug) });
  if (!v.ok) return v;
  const a = v.value;

  return sql.begin(async (tx) => {
    // Serialize same-key submissions so a double click can't create two businesses.
    await tx`select pg_advisory_xact_lock(hashtext(${key}))`;
    const [existing] = await tx`select merchant_id from merchant_application_key where idempotency_key = ${key}`;
    if (existing) return { ok: true as const, merchantId: existing.merchant_id as string };

    const base = slugify(a.businessName);
    const taken = await tx`select slug from merchant where slug = ${base} or slug like ${base + "-%"}`;
    const used = new Set(taken.map((r) => r.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;

    const { agree: _agree, ...application } = a;
    const [m] = await tx`
      insert into merchant (slug, name, description, phone, email, website, status, application)
      values (${slug}, ${a.businessName}, ${a.description}, ${a.phone}, ${a.email}, ${a.website}, 'applied',
              ${tx.json({ ...application, appliedAt: new Date().toISOString() } as postgres.JSONValue)})
      returning id`;
    const merchantId = m.id as string;
    await tx`
      insert into merchant_location (merchant_id, address_line1, city, state, postal_code, town_id, phone)
      values (${merchantId}, ${a.address1}, ${a.city}, ${a.state}, ${a.postal},
              (select id from town where slug = ${a.town}), ${a.phone})`;
    await tx`insert into merchant_invite (merchant_id, email, role) values (${merchantId}, ${a.email}, 'owner')`;
    await tx`insert into merchant_application_key (idempotency_key, merchant_id) values (${key}, ${merchantId})`;

    const data = { merchantId, businessName: a.businessName };
    await enqueue(tx, { key: `apply:${merchantId}:applicant`, kind: "merchant_application_received", to: a.email, data });
    for (const admin of adminEmails.map((x) => x.trim().toLowerCase()).filter(Boolean)) {
      await enqueue(tx, { key: `apply:${merchantId}:admin:${admin}`, kind: "admin_new_application", to: admin, data });
    }
    await audit(tx, { actor: null, action: "merchant.apply", entityType: "merchant", entityId: merchantId, after: { slug, status: "applied" } });
    return { ok: true as const, merchantId };
  });
}
