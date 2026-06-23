import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

const frontendUrl = "http://127.0.0.1:3000";
const apiUrl = "http://127.0.0.1:5130";
const e2eDbPath = path.resolve(process.cwd(), ".tmp", `e2e-${Date.now()}.sqlite`);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: frontendUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  globalSetup: "./playwright/global.setup.ts",
  globalTeardown: "./playwright/global.teardown.ts",
  webServer: [
    {
      command: "dotnet run --project ../FishingTracker.Api/FishingTracker.Api.csproj",
      url: `${apiUrl}/api/health`,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        ASPNETCORE_URLS: apiUrl,
        ASPNETCORE_ENVIRONMENT: "Development",
        ConnectionStrings__Postgres: `Data Source=${e2eDbPath}`,
        Cors__AllowedOrigins__0: frontendUrl,
      },
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
      url: frontendUrl,
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
      env: {
        NEXT_PUBLIC_API_BASE_URL: apiUrl,
      },
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
