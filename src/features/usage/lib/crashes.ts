import { callName } from "./names";

// What Prisma's codes and JavaScript's own errors mean. The full story is in Railway's log.
const MEANING: Record<string, string> = {
  P1001: "The database couldn’t be reached", P1002: "The database took too long to answer", P1008: "The database took too long", P1017: "The database closed the connection",
  P2002: "Something with that name was already saved", P2003: "It pointed to something that doesn’t exist", P2021: "A table is missing from the database", P2022: "A column is missing from the database",
  P2024: "The database was too busy", P2025: "What it was changing no longer exists", P2028: "A group of changes took too long", P2034: "Two changes got in each other’s way",
  TypeError: "A mistake in our code", ReferenceError: "A mistake in our code", RangeError: "A mistake in our code", SyntaxError: "An answer wasn’t in the shape we expected",
  TimeoutError: "Something took too long to answer", AbortError: "It was stopped before it finished", PrismaClientInitializationError: "The database couldn’t be reached", PrismaClientValidationError: "A mistake in our code",
};
/** Turns a saved crash, "api/goals PUT: ErrorName P2024", into words. `code` is what to give someone who will fix it. */
export function crashInWords(details: string): { where: string; what: string; code: string } {
  const split = details.indexOf(": ");
  if (split < 0) return { where: details, what: "Something went wrong", code: "" };
  const code = details.slice(split + 2), words = code.split(" ").reverse();
  return { where: callName(details.slice(0, split)), what: words.map(w => MEANING[w]).find(Boolean) ?? "Something went wrong", code };
}
