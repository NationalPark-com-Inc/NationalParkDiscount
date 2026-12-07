import type postgres from "postgres";

export type AuditRow = { id: number; action: string; entityType: string; entityId: string | null; actorEmail: string | null; createdAt: Date; after: unknown };

export async function recentAudit(sql: postgres.Sql, limit = 30, entityId?: string): Promise<AuditRow[]> {
  const rows = await sql`
    select a.id, a.action, a.entity_type, a.entity_id, a.created_at, a.after, u.email
    from audit_event a left join auth.users u on u.id = a.actor_user_id
    ${entityId ? sql`where a.entity_id = ${entityId}` : sql``}
    order by a.id desc limit ${limit}`;
  return rows.map((r) => ({ id: Number(r.id), action: r.action, entityType: r.entity_type, entityId: r.entity_id, actorEmail: r.email, createdAt: r.created_at, after: r.after }));
}
