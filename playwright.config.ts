import { defineConfig, devices } from "@playwright/test";

const beDir = process.env.SERVIO_BE_DIR ?? "../servio-be";

const fakeInboxBase = (
  process.env.FAKE_INBOX_URL ?? "http://localhost:4010"
).replace(/\/+$/, "");

const databaseUrl =
  process.env.E2E_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5435/servio_e2e?schema=public";

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://localhost:3100" },
  // Project and test order are load-bearing: the backend allows 10 failed login/code attempts per 15 minutes, so the lockout journey (6 failures) runs last.
  projects: [
    {
      name: "setup",
      testMatch: "**/auth.setup.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "logged-in",
      testDir: "./e2e/journeys/logged-in",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/user.json",
      },
    },
    {
      name: "anon",
      testDir: "./e2e/journeys/anon",
      dependencies: ["logged-in"],
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node e2e/fake-inbox/server.mjs",
      url: `${fakeInboxBase}/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: { FAKE_INBOX_PORT: "4010" },
    },
    {
      command: `pnpm --dir ${beDir} build && node ${beDir}/dist/index.js`,
      url: "http://localhost:5000/health",
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        DATABASE_URL: databaseUrl,
        PORT: "5000",
        FRONTEND_URL: "http://localhost:3100",
        BREVO_API_URL: `${fakeInboxBase}/send`,
        BREVO_API_KEY: "e2e-test-key",
        MAIL_FROM: "verified-sender@example.com",
        JWT_SECRET: "e2e-secret-at-least-32-characters-long",
        BCRYPT_ROUNDS: "4",
        TRUST_PROXY: "0",
        NODE_ENV: "test",
      },
    },
    {
      command: "pnpm dev --port 3100",
      url: "http://localhost:3100/login",
      reuseExistingServer: false,
      timeout: 180_000,
      env: { API_BASE_URL: "http://localhost:5000" },
    },
  ],
});
