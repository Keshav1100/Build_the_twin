import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 65000,
  use: {
    baseURL: process.env.BASE_URL || "http://localhost:3101",
    viewport: { width: 1440, height: 960 },
  },
});
