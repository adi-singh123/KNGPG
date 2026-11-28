import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
function createClient() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url?.startsWith("libsql://") && !url?.startsWith("https://")) {
    throw new Error("Set TURSO_DATABASE_URL to your Turso libSQL database URL.");
  }
  const adapter = new PrismaLibSQL({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  return new PrismaClient({ adapter, log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"] });
}
export const db = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
