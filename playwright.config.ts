import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const envFile = path.resolve(import.meta.dirname, ".env.e2e");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const PORT_OF_DEV_SERVER_ON_REAL_DATABASE = "3001";
const E2E_PORT = "3101";
const FIRST_COMPILE_AND_REMOTE_DATABASE_TIMEOUT_MS = 15_000;

const baseURL = process.env.BETTER_AUTH_URL ?? `http://localhost:${E2E_PORT}`;
const port = new URL(baseURL).port;
if (port === PORT_OF_DEV_SERVER_ON_REAL_DATABASE) {
  throw new Error(
    `BETTER_AUTH_URL uses port ${port}, where the regular dev server reads the real database. Use ${E2E_PORT} in .env.e2e.`,
  );
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  expect: {
    timeout: FIRST_COMPILE_AND_REMOTE_DATABASE_TIMEOUT_MS,
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        permissions: ["clipboard-read", "clipboard-write"],
      },
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["Pixel 7"],
        permissions: ["clipboard-read", "clipboard-write"],
      },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  webServer: {
    command: `pnpm --filter web exec next dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
