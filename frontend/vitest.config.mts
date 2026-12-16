import { defineConfig } from "vitest/config";
export default defineConfig({
  resolve: { alias: { "@": process.cwd() } },
  test: {
    environment: "jsdom",
    include: ["tests/unit/*.test.tsx"],
    setupFiles: ["./tests/setup.ts"],
  },
});
