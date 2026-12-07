import "server-only";
import postgres from "postgres";

// One connection pool per server process. In production DATABASE_URL is Supabase's pooled
// (transaction mode) connection string, which doesn't support prepared statements.
let sql: postgres.Sql | undefined;

export function getSql(): postgres.Sql {
  if (!sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    sql = postgres(url, { prepare: false, max: 5, idle_timeout: 20, onnotice: () => {} });
  }
  return sql;
}
