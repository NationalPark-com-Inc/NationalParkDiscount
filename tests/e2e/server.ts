// Runs the production build (`next start`) against a seeded throwaway database.
// Build first with `npm run build`; the test suite builds automatically if .next is missing.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { startTestDb, type TestDb } from "../db/harness";

const ROOT = path.resolve(__dirname, "../..");

export type TestSite = { db: TestDb; base: string; get(p: string): Promise<{ status: number; html: string }>; stop(): Promise<void> };

export async function startSite(): Promise<TestSite> {
  if (!existsSync(path.join(ROOT, ".next/BUILD_ID"))) {
    const b = spawnSync("npx", ["next", "build"], { cwd: ROOT, encoding: "utf8" });
    if (b.status !== 0) throw new Error(`next build failed:\n${b.stdout}\n${b.stderr}`);
  }
  const db = await startTestDb({ seed: true });
  const port = 40000 + Math.floor(Math.random() * 9000);
  const child: ChildProcess = spawn("npx", ["next", "start", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: db.url, NEXT_PUBLIC_SITE_URL: "https://www.nationalparkdiscounts.com" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  child.stdout?.on("data", (d) => (log += d));
  child.stderr?.on("data", (d) => (log += d));
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try { await fetch(base + "/robots.txt"); break; } catch {
      if (i > 120) throw new Error(`next start did not come up:\n${log}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  return {
    db,
    base,
    async get(p) {
      const res = await fetch(base + p, { redirect: "manual" });
      return { status: res.status, html: await res.text() };
    },
    async stop() {
      child.kill("SIGTERM");
      await db.stop();
    },
  };
}
