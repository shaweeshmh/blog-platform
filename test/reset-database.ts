import { afterAll, beforeEach } from "vitest";
import { db } from "@/server/db";
import { assertTestDatabase } from "./database";

assertTestDatabase(process.env.DATABASE_URL);

// Every test starts from empty tables. Listing them from Postgres means new
// tables are picked up without touching this file.
beforeEach(async () => {
  const tables = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;

  const names = tables.map(({ tablename }) => `"${tablename}"`).join(", ");
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${names} CASCADE`);
});

afterAll(async () => {
  await db.$disconnect();
});
