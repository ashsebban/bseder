import { createHash } from "node:crypto";

// Turns planned items into Google events, and works out what to change. Google gets a copy only:
// nothing is ever read back into Beseder.
export const DAYS_AHEAD = 14;
const MARK = "Your plans from Beseder. Change them in Beseder, not here: changes made here can be replaced.";

/** The end is different for each account, so two accounts sharing one Google login don't mix. */
export const calendarDescription = (userId: string) => `${MARK} (${userId.slice(0, 8)})`;
export const isBesederCalendar = (c: { description?: string; accessRole?: string }) => c.accessRole === "owner" && !!c.description?.startsWith(MARK);

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.length > 64) return false;
  try { new Intl.DateTimeFormat("en-US", { timeZone: value }); return true; } catch { return false; }
}
/** YYYY-MM-DD on the calendar in that zone. */
export const dateIn = (timeZone: string, at: Date) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
export function addDays(iso: string, days: number) {
  const date = new Date(iso + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export interface Plan {
  id: string; date: string; time: string; minutes: number; title: string; location: string | null; done: boolean;
  /** The day it belongs to, when that isn't the day it starts: something finished just after midnight. */
  day?: string;
}
/** A goal ticked off with a finish time and no plan. It goes where the day's timeline shows it: the minutes before it was finished. */
export function finishedPlan(finishedAt: Date, minutes: number): Pick<Plan, "date" | "time" | "day"> {
  const start = new Date(finishedAt.getTime() - minutes * 60_000).toISOString(); // clock times are stored as if they were UTC
  return { date: start.slice(0, 10), time: start.slice(11, 16), day: finishedAt.toISOString().slice(0, 10) };
}
export interface PlanEvent { id: string; body: Record<string, unknown> }
export interface SavedEvent { id: string; mark?: string; date?: string }

export function toPlanEvent(plan: Plan, timeZone: string): PlanEvent {
  const start = new Date(`${plan.date}T${plan.time}:00Z`); // only for adding minutes; the zone is sent beside it
  const clock = (at: Date) => ({ dateTime: at.toISOString().slice(0, 19), timeZone });
  const body = {
    summary: (plan.done ? "✓ " : "") + plan.title, location: plan.location ?? "", status: "confirmed",
    start: clock(start), end: clock(new Date(start.getTime() + plan.minutes * 60_000)),
    reminders: { useDefault: false, overrides: [] }, // Beseder does its own reminding
  };
  const mark = createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 16);
  // Google allows only some letters in an id. A row's id without dashes fits, and never repeats.
  return { id: plan.id.replaceAll("-", ""), body: { ...body, extendedProperties: { private: { beseder: mark, besederDate: plan.day ?? plan.date } } } };
}
const markOf = (event: PlanEvent) => (event.body.extendedProperties as { private: { beseder: string } }).private.beseder;

/** Leaves alone past days, and anything someone added to the calendar themselves. */
export function planChanges(wanted: readonly PlanEvent[], saved: readonly SavedEvent[], today: string) {
  const there = new Map(saved.map(s => [s.id, s])), keep = new Set(wanted.map(event => event.id));
  return {
    add: wanted.filter(event => !there.has(event.id)),
    change: wanted.filter(event => there.has(event.id) && there.get(event.id)!.mark !== markOf(event)),
    remove: saved.filter(s => s.mark && s.date && s.date >= today && !keep.has(s.id)).map(s => s.id),
  };
}
