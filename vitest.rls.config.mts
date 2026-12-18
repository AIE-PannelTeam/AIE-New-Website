import { defineConfig } from "vitest/config";

// Live RLS check reads the Supabase URL + anon key from .env.local (never committed).
try {
  process.loadEnvFile(".env.local");
} catch {
  /* not configured: the suite skips itself */
}

export default defineConfig({
  test: { include: ["tests/rls/**/*.test.ts"], environment: "node", testTimeout: 15000 },
});
