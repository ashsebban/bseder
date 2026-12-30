import { db } from "@/lib/db";
import { dayStart, daysBefore, usageDay } from "../lib/days";
import type { CountRow, Range } from "../lib/summary";
import { SERVICES } from "../lib/names";
import { saveCounts } from "./counter";
import { tableSizes, type TableSize } from "./daily";

export interface UsageReport {
  /** When these numbers were read. */
  asOf: string;
  today: string;
  rows: CountRow[];
  people: { all: number; active: Record<Range, number>; joined: Record<Range, number> };
  /** Null when the database wouldn't say. */
  tables: TableSize[] | null;
  server: { memory: number; since: string };
  /** Services whose key isn't in Railway. */
  off: string[];
}

/** Only for the admin page, which checks who is asking. */
export async function getUsage(): Promise<UsageReport> {
  await saveCounts(); // so the page is up to the minute
  const today = usageDay(new Date()), since = (range: Range) => ({ gte: dayStart(daysBefore(today, range - 1)) });
  const active = (range: Range) => db.user.count({ where: { deletedAt: null, lastActiveAt: since(range) } });
  const joined = (range: Range) => db.user.count({ where: { deletedAt: null, createdAt: since(range) } });
  const [rows, all, a1, a7, a30, j1, j7, j30, tables] = await Promise.all([
    db.usageCount.findMany({ where: { day: { gte: daysBefore(today, 31) } } }), // always the whole month so far
    db.user.count({ where: { deletedAt: null } }),
    active(1), active(7), active(30), joined(1), joined(7), joined(30),
    tableSizes().catch(error => { console.warn("[usage] sizes", error instanceof Error ? error.name : ""); return null; }),
  ]);
  return {
    asOf: new Date().toISOString(), today, rows: rows.map(r => ({ ...r, totalMs: Number(r.totalMs), bytes: Number(r.bytes) })),
    people: { all, active: { 1: a1, 7: a7, 30: a30 }, joined: { 1: j1, 7: j7, 30: j30 } },
    tables, server: { memory: process.memoryUsage().rss, since: new Date(Date.now() - process.uptime() * 1000).toISOString() },
    off: SERVICES.filter(s => s.key && !process.env[s.key]?.trim()).map(s => s.name),
  };
}
