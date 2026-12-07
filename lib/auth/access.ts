import type postgres from "postgres";

type Sql = postgres.Sql | postgres.TransactionSql;

export type Membership = { merchantId: string; role: "owner" | "staff" };
export type Actor = { userId: string; email: string; isAdmin: boolean; memberships: Membership[] };

export class Forbidden extends Error {
  constructor(msg = "You don't have access to that.") { super(msg); this.name = "Forbidden"; }
}
export class Conflict extends Error {
  constructor(msg: string) { super(msg); this.name = "Conflict"; }
}

export async function loadActor(sql: Sql, userId: string, email: string): Promise<Actor> {
  const [admin] = await sql`select 1 from app_admin where user_id = ${userId}`;
  const rows = await sql`select merchant_id, role from merchant_member where user_id = ${userId} order by created_at`;
  return {
    userId,
    email,
    isAdmin: Boolean(admin),
    memberships: rows.map((r) => ({ merchantId: r.merchant_id, role: r.role })),
  };
}

/**
 * Run on every sign-in: keep admin rights in step with ADMIN_EMAILS and accept any open
 * invitations for this email address.
 */
export async function onSignIn(sql: postgres.Sql, user: { id: string; email: string }, adminEmails: string[]): Promise<Actor> {
  const email = user.email.trim().toLowerCase();
  const admins = adminEmails.map((e) => e.trim().toLowerCase()).filter(Boolean);
  await sql.begin(async (tx) => {
    if (admins.includes(email)) {
      await tx`insert into app_admin (user_id) values (${user.id}) on conflict do nothing`;
    } else {
      await tx`delete from app_admin where user_id = ${user.id}`;
    }
    const invites = await tx`
      update merchant_invite set accepted_at = now(), accepted_by = ${user.id}
      where lower(email) = ${email} and accepted_at is null
      returning merchant_id, role`;
    for (const inv of invites) {
      await tx`
        insert into merchant_member (merchant_id, user_id, role) values (${inv.merchant_id}, ${user.id}, ${inv.role})
        on conflict (merchant_id, user_id) do nothing`;
    }
  });
  return loadActor(sql, user.id, email);
}

export function canManageMerchant(a: Actor, merchantId: string): boolean {
  return a.isAdmin || a.memberships.some((m) => m.merchantId === merchantId);
}

export function isOwner(a: Actor, merchantId: string): boolean {
  return a.isAdmin || a.memberships.some((m) => m.merchantId === merchantId && m.role === "owner");
}

export function assertAdmin(a: Actor): void {
  if (!a.isAdmin) throw new Forbidden();
}

export function assertCanManage(a: Actor, merchantId: string): void {
  if (!canManageMerchant(a, merchantId)) throw new Forbidden();
}
