import { Prisma } from "@prisma/client";
export function isRetryableTransactionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2028"].includes(error.code)) return true;
  return error instanceof Error && /write conflict|deadlock|transaction already closed|transaction not found|expired transaction/i.test(error.message);
}
export async function withTransactionRetry<T>(operation: () => Promise<T>, label = "transaction"): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try { return await operation(); }
    catch (error) {
      if (attempt >= 4 || !isRetryableTransactionError(error)) throw error;
      console.warn(`[${label}] retrying transaction (attempt ${attempt}/4)`);
      await new Promise(resolve => setTimeout(resolve, 75 * attempt + Math.floor(Math.random() * 125)));
    }
  }
}
