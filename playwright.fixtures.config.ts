import { defineConfig, devices } from "@playwright/test";

/**
 * E2E against a build that uses the TEST catalog (fake "Test Subject" rows,
 * fake enquiry id). Built into .next-e2e so it never touches the real .next.
 * Run: npm run e2e:fixtures
 */
const PORT = Number(process.env.E2E_FIXTURE_PORT ?? 3200);
const env = { NEXT_DIST_DIR: ".next-e2e", AIE_TEST_CATALOG: "1" };

export default defineConfig({
  testDir: "tests/e2e-fixtures",
  timeout: 60_000,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/programs`,
    env,
    reuseExistingServer: true,
    timeout: 300_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
