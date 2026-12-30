import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { dayStart, daysBefore } from "../lib/days";

export interface TableSize { table: string; rows: number; bytes: number }

/** How big each table is. MySQL normally answers from a day-old note; the hint makes it look again. */
export async function tableSizes(): Promise<TableSize[]> {
  const found = await db.$queryRaw<{ name: string; bytes: bigint | number | null }[]>`
    SELECT /*+ SET_VAR(information_schema_stats_expiry = 0) */ TABLE_NAME AS name, DATA_LENGTH + INDEX_LENGTH AS bytes
    FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`;
  const tables = found.filter(t => /^\w+$/.test(t.name));
  if (!tables.length) return [];
  // MySQL's own row counts are guesses, so count. The names come from the database, never from a person.
  const counts = await db.$queryRaw<{ name: string; n: bigint | number }[]>(
    Prisma.join(tables.map(t => Prisma.sql`SELECT ${t.name} AS name, COUNT(*) AS n FROM ${Prisma.raw("`" + t.name + "`")}`), " UNION ALL "));
  const rows = new Map(counts.map(c => [c.name, Number(c.n)]));
  return tables.map(t => ({ table: t.name, rows: rows.get(t.name) ?? 0, bytes: Number(t.bytes ?? 0) })).sort((a, b) => b.bytes - a.bytes || b.rows - a.rows);
}

const KEEP_COUNTS_DAYS = 400, KEEP_CRASHES_DAYS = 90;
/** Once a day: note how big the database is, and clear out what is too old to be useful. */
export async function tidyUp(today: string) {
  const bytes = (await tableSizes()).reduce((sum, t) => sum + t.bytes, 0);
  const size = { day: today, kind: "size", name: "database" };
  await db.usageCount.upsert({ where: { day_kind_name: size }, create: { ...size, bytes }, update: { bytes } });
  await db.usageCount.deleteMany({ where: { day: { lt: daysBefore(today, KEEP_COUNTS_DAYS) } } });
  await db.adminEvent.deleteMany({ where: { type: "error", createdAt: { lt: dayStart(daysBefore(today, KEEP_CRASHES_DAYS)) } } });
}
