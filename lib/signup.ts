import type postgres from "postgres";

export type SignupInput = { email: string; destination: string | null; consent: boolean };
export type SignupResult = "ok" | "invalid" | "no-consent";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Destination-specific email opt-in. Stores nothing without explicit consent; repeats are harmless. */
export async function subscribe(sql: postgres.Sql, input: SignupInput): Promise<SignupResult> {
  if (!input.consent) return "no-consent";
  const email = input.email.trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return "invalid";
  const destination = input.destination?.trim() || null;
  if (destination) {
    const [known] = await sql`
      select 1 from park where slug = ${destination} union all select 1 from town where slug = ${destination} limit 1`;
    if (!known) return "invalid";
  }
  await sql`
    insert into email_subscriber (email, destination, consented_at, source)
    values (${email}, ${destination}, now(), 'home')
    on conflict (lower(email), coalesce(destination, '')) do nothing`;
  return "ok";
}
