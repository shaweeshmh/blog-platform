import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

function createPrismaClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({
    adapter,
    // Password hashes are left out of every query unless one explicitly asks
    // for them, so they can't end up in an API response by accident.
    omit: { user: { passwordHash: true } },
  });
}

type Database = ReturnType<typeof createPrismaClient>;

// One client per process. In development Next re-evaluates modules on every
// change, and without this each reload would open a new connection pool until
// Postgres runs out of connections.
const globalForPrisma = globalThis as unknown as { prisma?: Database };

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
