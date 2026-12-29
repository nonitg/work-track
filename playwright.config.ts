import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173";

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  use: { baseURL, timezoneId: "America/Los_Angeles", trace: "retain-on-failure" },
  webServer: { command: "npm run preview", url: baseURL },
  projects: [
    { name: "iPhone", use: devices["iPhone 15"] },
    { name: "Android", use: devices["Pixel 7"] },
  ],
});
