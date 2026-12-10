import { connection } from "next/server";
import { db } from "@/server/db";

export async function GET() {
  await connection();

  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
