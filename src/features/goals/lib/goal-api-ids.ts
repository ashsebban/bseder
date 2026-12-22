import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";

export const RESERVED_GOAL_IDS = [
  "__omer__", "__pack_chanukah__", "__pack_daf_yomi__", "__pack_elul_selichot__",
  "__pack_kotel__", "__pack_maariv__", "__pack_mincha__", "__pack_shacharis__",
  "__pack_shema_morning__", "__pack_shema_night__", "__pack_tefillin__",
  "__pre_arba_minim__", "__pre_bikur_cholim__", "__pre_candles__",
  "__pre_chafetz_chaim__", "__pre_cheshbon_nefesh__", "__pre_gratitude__",
  "__pre_hachnasas_orchim__", "__pre_havdalah__", "__pre_high_holiday_seats__",
  "__pre_lulav_esrog__", "__pre_maaser__", "__pre_mezuzot__", "__pre_mishloach_manot__",
  "__pre_mussar__", "__pre_shnayim_mikrah__", "__pre_tehillim__", "__pre_tzedakah_daily__", "__pre_volunteer__",
] as const;
const reserved = new Set<string>(RESERVED_GOAL_IDS);
const FOLLOWUP = "__maariv_shema_followup__:";
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
function formatted(hex: string) {
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function apiGoalIdToDb(clientId: string, userId: string): string {
  if (/^__maariv_shema_followup__:\d{4}-\d{2}-\d{2}$/.test(clientId)) {
    return formatted(digest([userId, FOLLOWUP]).slice(0, 24) + clientId.slice(FOLLOWUP.length).replaceAll("-", ""));
  }
  return reserved.has(clientId) ? formatted(digest([userId, clientId])) : clientId;
}

export function apiGoalIdFromDb(dbId: string, userId: string, _dueDate?: Date | null): string {
  for (const id of RESERVED_GOAL_IDS) if (apiGoalIdToDb(id, userId) === dbId) return id;
  const compact = dbId.replaceAll("-", "");
  if (compact.startsWith(digest([userId, FOLLOWUP]).slice(0, 24)) && /^[a-f0-9]{24}\d{8}$/.test(compact)) {
    const date = compact.slice(24);
    return `${FOLLOWUP}${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
  }
  return dbId;
}

export async function resolveGoalDbIds(tx: Prisma.TransactionClient, userId: string, clientIds: string[]) {
  const ids = [...new Set(clientIds)];
  const rows = await tx.goal.findMany({
    where: { userId, id: { in: [...new Set([...ids, ...ids.map(id => apiGoalIdToDb(id, userId))])] } },
    select: { id: true },
  });
  const owned = new Set(rows.map(row => row.id));
  return new Map(ids.map(id => {
    const scoped = apiGoalIdToDb(id, userId);
    return [id, owned.has(scoped) ? scoped : owned.has(id) ? id : scoped];
  }));
}
