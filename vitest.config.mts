import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

// Integration tests get their own database so they never touch development
// data. CI points this at its own Postgres service.
process.env.TEST_DATABASE_URL ??=
  "postgresql://blog:blog@localhost:5432/blog_test";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      // The real module throws when it isn't bundled for React Server Components.
      "server-only": fileURLToPath(
        new URL("./node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: [
        "src/server/**",
        "src/lib/**",
        "src/app/api/**",
        "src/features/**",
        "src/components/**",
        "src/store/**",
      ],
      exclude: ["**/*.test.{ts,tsx}"],
      reporter: ["text", "lcov"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: [...configDefaults.exclude, "**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          // A simulated browser, so components can render and be clicked.
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          // On a busy machine the first render and typing into a form can
          // take longer than the default 5 seconds.
          testTimeout: 15_000,
          setupFiles: ["./test/setup-dom.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.integration.test.ts"],
          globalSetup: ["./test/global-setup.ts"],
          setupFiles: ["./test/reset-database.ts"],
          env: { DATABASE_URL: process.env.TEST_DATABASE_URL },
          // Tests share one database, so files run one at a time.
          fileParallelism: false,
        },
      },
    ],
  },
});
