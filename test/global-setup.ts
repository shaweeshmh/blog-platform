import { execSync } from "node:child_process";
import { assertTestDatabase } from "./database";

// Runs once before the integration tests. Creates the test database if it
// doesn't exist yet and applies any migrations it's missing.
export default function setup() {
  const url = assertTestDatabase(process.env.TEST_DATABASE_URL);

  execSync("npx prisma migrate deploy", {
    env: { ...process.env, DATABASE_URL: url },
    stdio: "pipe",
  });
}
