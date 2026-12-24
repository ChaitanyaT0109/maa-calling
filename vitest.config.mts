import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: {
      // Tests never touch the network or spend credits.
      SARVAM_MOCK: "1",
    },
  },
});
