import { daysBefore } from "./days";
import { callName, SERVICES } from "./names";

export interface CountRow { day: string; kind: string; name: string; calls: number; failed: number; totalMs: number; bytes: number }
export type Range = 1 | 7 | 30;

interface Sum { calls: number; failed: number; ms: number; bytes: number }
const nothing = (): Sum => ({ calls: 0, failed: 0, ms: 0, bytes: 0 });
const add = (sum: Sum, row: CountRow) => { sum.calls += row.calls; sum.failed += row.failed; sum.ms += row.totalMs; sum.bytes += row.bytes; };
function byName(rows: CountRow[]) {
  const sums = new Map<string, Sum>();
  for (const row of rows) { if (!sums.has(row.name)) sums.set(row.name, nothing()); add(sums.get(row.name)!, row); }
  return sums;
}
const average = (total: number, calls: number) => calls ? total / calls : 0;

/** Everything the Usage tab shows for the last `range` days, today included. */
export function summarize(rows: CountRow[], today: string, range: Range) {
  const from = daysBefore(today, range - 1);
  const inRange = rows.filter(r => r.day >= from && r.day <= today);
  const of = (kind: string) => inRange.filter(r => r.kind === kind);

  const all = nothing();
  of("call").forEach(r => add(all, r));
  const days = Array.from({ length: range }, (_, i) => daysBefore(today, range - 1 - i));
  const perDay = (kind: string) => days.map(day => ({ day, value: of(kind).reduce((n, r) => r.day === day ? n + r.calls : n, 0) }));

  const calls = [...byName(of("call"))].map(([name, s]) => ({ name: callName(name), calls: s.calls, failed: s.failed, ms: average(s.ms, s.calls), bytes: average(s.bytes, s.calls) }))
    .sort((a, b) => b.calls - a.calls);

  const asked = byName(of("service"));
  const services = [...SERVICES, ...(asked.has("Other") ? [{ name: "Other", hosts: [], use: "Somewhere new", limit: undefined }] : [])]
    .map(({ name, use, limit }) => {
      const s = asked.get(name) ?? nothing();
      return { name, use, calls: s.calls, failed: s.failed, ms: average(s.ms, s.calls), limit: limit && { ...limit, used: usedOf(rows, today, name, limit.per) } };
    })
    .filter(s => s.calls || s.limit);

  const sizes = rows.filter(r => r.kind === "size").sort((a, b) => a.day.localeCompare(b.day));
  const before = sizes.filter(r => r.day < today && r.day >= daysBefore(today, 30))[0];
  const started = rows.reduce((first, r) => r.kind === "call" && r.day < first ? r.day : first, today);
  return {
    calls: { total: all.calls, failed: all.failed, ms: average(all.ms, all.calls), sent: all.bytes, perDay: perDay("call"), list: calls },
    peoplePerDay: perDay("people"), services, sizeBefore: before && { day: before.day, bytes: before.bytes },
    /** The first day with counts, when that is inside the days shown and so they may not be complete. */
    startedOn: started >= from && rows.some(r => r.kind === "call") ? started : null,
  };
}

function usedOf(rows: CountRow[], today: string, name: string, per: "day" | "month") {
  return rows.reduce((n, r) => r.kind === "service" && r.name === name && (per === "day" ? r.day === today : r.day.slice(0, 7) === today.slice(0, 7) && r.day <= today) ? n + r.calls : n, 0);
}

const NEARLY = 0.8;
/** Something to look at, and which part of Admin says more about it. */
export interface Warning { text: string; where: "services" | "log" }
/** What to look at today, in words. Empty when all is well. */
export function warnings(rows: CountRow[], today: string): Warning[] {
  const now = rows.filter(r => r.day === today), found: Warning[] = [];
  for (const { name, limit } of SERVICES) {
    const row = now.find(r => r.kind === "service" && r.name === name);
    // One or two misses happen to everyone.
    if (row && row.failed >= 3 && row.failed / row.calls >= 0.25) found.push({ text: `${name} failed ${row.failed} of ${row.calls} times today.`, where: "services" });
    if (!limit) continue;
    const used = usedOf(rows, today, name, limit.per);
    if (used >= limit.calls * NEARLY) found.push({ text: `${name} has had ${used.toLocaleString("en-US")} of its ${limit.calls.toLocaleString("en-US")} free requests ${limit.per === "day" ? "today" : "this month"}.`, where: "services" });
  }
  for (const row of now) if (row.kind === "call" && row.failed) found.push({ text: `“${callName(row.name)}” failed ${row.failed === 1 ? "once" : `${row.failed} times`} today.`, where: "log" });
  return found;
}

/** The whole of yesterday, to judge today by. Null when it wasn't counted. */
export function yesterday(rows: CountRow[], today: string) {
  const day = rows.filter(r => r.day === daysBefore(today, 1)), sum = (kind: string, of: "calls" | "failed") => day.reduce((n, r) => r.kind === kind ? n + r[of] : n, 0);
  return day.some(r => r.kind === "call") ? { people: sum("people", "calls"), calls: sum("call", "calls"), failed: sum("call", "failed") } : null;
}
/** Long enough that someone would notice waiting. */
export const isSlow = (ms: number) => ms >= 1500;

export function sizeText(bytes: number) {
  if (bytes < 1000) return `${Math.round(bytes)} bytes`;
  if (bytes < 999_500) return `${Math.round(bytes / 1000)} KB`;
  if (bytes < 999_500_000) return `${(bytes / 1e6).toFixed(bytes < 9.95e6 ? 1 : 0)} MB`;
  return `${(bytes / 1e9).toFixed(1)} GB`;
}
export const timeText = (ms: number) => ms < 999.5 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
