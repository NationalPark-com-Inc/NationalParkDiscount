import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    include: ["tests/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 120_000,
    // DB and e2e suites each start their own Postgres; run files one at a time.
    fileParallelism: false,
    server: { deps: { inline: ["server-only"] } },
  },
});
