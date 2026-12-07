import type postgres from "postgres";

type Sql = postgres.Sql | postgres.TransactionSql;

export type AuditEntry = {
  actor: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
};

/** Record a sensitive change. Call inside the same transaction as the change. */
export async function audit(tx: Sql, e: AuditEntry): Promise<void> {
  await tx`
    insert into audit_event (actor_user_id, action, entity_type, entity_id, before, after)
    values (${e.actor}, ${e.action}, ${e.entityType}, ${e.entityId},
            ${e.before === undefined ? null : tx.json(e.before as postgres.JSONValue)},
            ${e.after === undefined ? null : tx.json(e.after as postgres.JSONValue)})`;
}
