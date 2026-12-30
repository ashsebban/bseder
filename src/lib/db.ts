// Prisma client singleton.
// Next.js can load this file more than once: after every save in development, and for
// instrumentation.ts in production. They all share one client, so one set of connections.
import { Prisma, PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

globalForPrisma.prisma = db;

function isClosedConnectionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P1017") return true;
  if (!(error instanceof Error)) return false;
  return error.message.includes("Server has closed the connection");
}

export async function withPrismaReconnectRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isClosedConnectionError(error)) throw error;

    console.warn("[prisma] closed connection detected; reconnecting and retrying query once");
    await db.$disconnect().catch(() => undefined);
    await db.$connect();
    return operation();
  }
}
