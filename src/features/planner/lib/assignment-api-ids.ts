import { createHash } from "node:crypto";
export function apiAssignmentIdToDb(clientId: string, userId: string) {
  return clientId.startsWith("generated:") ? `a_${createHash("sha256").update(`${userId}\0${clientId}`).digest("hex").slice(0, 32)}` : clientId;
}
