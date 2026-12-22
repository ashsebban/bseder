import { defineConfig } from "@playwright/test";

const database = process.env.DATABASE_URL;
if (!database || !/^\/[\w]+_e2e$/.test(new URL(database).pathname)) {
  throw new Error("Use a disposable MySQL database named *_e2e for these tests.");
}
export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  fullyParallel: false,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3100",
    timezoneId: "UTC",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {},
  },
  webServer: {
    command: "npm start -- --hostname localhost --port 3100",
    url: "http://localhost:3100/icon.svg",
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_URL: database,
      AUTH_SECRET: "isolated-e2e-auth-secret-at-least-32-characters",
      AUTH_URL: "http://localhost:3100",
      AUTH_TRUST_HOST: "true",
    },
  },
});
