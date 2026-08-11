import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["worker/sleeper/live.smoke.test.ts"],
    env: {
      SLEEPER_LIVE: "1",
    },
  },
});
