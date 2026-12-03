import { defineConfig } from "vitest/config";

// Rendered component tests (jsdom). The source checks in *.test.mjs still run
// under node --test; see the "test" script.
export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    include: ["src/**/__tests__/**/*.test.tsx"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
