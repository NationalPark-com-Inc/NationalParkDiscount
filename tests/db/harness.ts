// Starts a throwaway Postgres 16 for a test file: initdb into a temp dir, listen on a
// unix socket in that dir only, load the auth stub, the migration and (optionally) the seed.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, chmodSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import postgres from "postgres";

const ROOT = path.resolve(__dirname, "../..");

function pgBin(name: string): string {
  for (const dir of ["/usr/lib/postgresql/16/bin", "/opt/homebrew/opt/postgresql@16/bin", "/usr/local/opt/postgresql@16/bin"]) {
    const p = path.join(dir, name);
    if (existsSync(p)) return p;
  }
  return name; // on PATH
}

const isRoot = process.getuid?.() === 0;
function run(cmd: string, args: string[]) {
  // Postgres refuses to run as root; in root containers, run it as the postgres user.
  const [c, a] = isRoot ? ["runuser", ["-u", "postgres", "--", cmd, ...args]] : [cmd, args];
  const r = spawnSync(c, a as string[], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr || r.stdout}`);
}

export type TestDb = { sql: postgres.Sql; url: string; stop(): Promise<void> };

export async function startTestDb(opts: { seed?: boolean } = {}): Promise<TestDb> {
  const dir = mkdtempSync(path.join(tmpdir(), "npd-pg-"));
  chmodSync(dir, 0o777);
  const data = path.join(dir, "data");
  const port = 50000 + Math.floor(Math.random() * 10000);
  run(pgBin("initdb"), ["-D", data, "-U", "postgres", "--auth=trust", "-E", "UTF8", "--no-locale"]);
  run(pgBin("pg_ctl"), [
    "-D", data, "-l", path.join(dir, "log"), "-w",
    "-o", `-k ${dir} -p ${port} -c listen_addresses='' -c fsync=off -c TimeZone=UTC`,
    "start",
  ]);
  const url = `postgres://postgres@/postgres?host=${encodeURIComponent(dir)}&port=${port}`;
  const sql = postgres(url, { onnotice: () => {}, max: 4 });

  await sql.file(path.join(ROOT, "tests/db/auth-stub.sql"));
  const migDir = path.join(ROOT, "supabase/migrations");
  for (const f of readdirSync(migDir).filter((f) => f.endsWith(".sql")).sort()) {
    await sql.unsafe(readFileSync(path.join(migDir, f), "utf8"));
  }
  if (opts.seed) await sql.unsafe(readFileSync(path.join(ROOT, "supabase/seed.sql"), "utf8"));

  return {
    sql,
    url,
    async stop() {
      await sql.end({ timeout: 5 });
      try { run(pgBin("pg_ctl"), ["-D", data, "-m", "immediate", "stop"]); } catch {}
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

/** Run fn as a Supabase role (anon/authenticated) inside a rolled-back transaction. */
export async function asRole<T>(
  sql: postgres.Sql,
  role: "anon" | "authenticated",
  fn: (tx: postgres.TransactionSql) => Promise<T>,
  userId?: string,
): Promise<T> {
  let out!: T;
  await sql
    .begin(async (tx) => {
      if (userId) await tx`select set_config('request.jwt.claim.sub', ${userId}, true)`;
      await tx.unsafe(`set local role ${role}`);
      out = await fn(tx);
      throw new Rollback();
    })
    .catch((e) => {
      if (!(e instanceof Rollback)) throw e;
    });
  return out;
}
class Rollback extends Error {}

/** Create a sign-in user the way Supabase Auth would (auth.users row), returning its id. */
export async function createUser(sql: postgres.Sql, email: string): Promise<string> {
  const [u] = await sql`insert into auth.users (email) values (${email}) returning id`;
  return u.id as string;
}
