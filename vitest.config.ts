import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/*/test/**/*.test.{ts,tsx}", "apps/studio/test/**/*.test.{ts,tsx}"],
    globalSetup: ["packages/visual-runtime/test/build-plans.ts", "packages/compiler/test/build-module.ts"],
  },
});
