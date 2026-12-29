/** A day and a clock time, with no time zone of their own. */
export interface When { date: string; time: string }
/** A time every week. 0 is Sunday. */
export interface Slot { day: number; time: string }

export function isZone(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }); return true; } catch { return false; }
}
export const addDaysIso = (iso: string, days: number) => new Date(Date.parse(iso + "T00:00:00Z") + days * 86_400_000).toISOString().slice(0, 10);
export const weekday = (iso: string) => new Date(iso + "T00:00:00Z").getUTCDay();
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** What the clock says somewhere at one moment. */
export function clockIn(zone: string, at: Date | number): When {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
  const get = (type: string) => parts.find(p => p.type === type)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}
const asUtc = ({ date, time }: When) => Date.parse(`${date}T${time}:00Z`);
/** The moment a clock somewhere shows this. A time skipped when the clocks change becomes the one an hour later. */
export function moment(when: When, zone: string): number {
  const wanted = asUtc(when);
  let at = wanted;
  for (let i = 0; i < 2; i += 1) at += wanted - asUtc(clockIn(zone, at));
  return at;
}
export const convert = (when: When, from: string, to: string): When => from === to ? when : clockIn(to, moment(when, from));

/** Weekly times as someone elsewhere has them: Monday 8pm in New York is Tuesday 3am in Jerusalem. `near` picks summer or winter time. */
export function slotsIn(slots: readonly Slot[], from: string, to: string, near: string): Slot[] {
  return slots.map(({ day, time }) => {
    const there = convert({ date: addDaysIso(near, (day - weekday(near) + 7) % 7), time }, from, to);
    return { day: weekday(there.date), time: there.time };
  }).sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
}
/** Each day from one date to another that has a weekly time. */
export function plannedDays(slots: readonly Slot[], from: string, to: string): When[] {
  const days: When[] = [];
  for (let date = from; date <= to; date = addDaysIso(date, 1)) {
    const slot = slots.find(s => s.day === weekday(date));
    if (slot) days.push({ date, time: slot.time });
  }
  return days;
}
