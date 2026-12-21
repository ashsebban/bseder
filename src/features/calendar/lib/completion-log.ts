import { addDays, parseIsoDate, toIsoDate } from "../../../lib/date";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";

export type CompletionLog = { date: string; finish?: string; duration?: number };

// A log belongs to the original checklist occurrence. Its time belongs to the
// day it happened. Split an interval at midnight only for timeline display.
export function loggedBlock(a: DayAssignment, day: string): DayAssignment | null {
  if (!a.completed || !a.loggedDate || !a.completedAt || !a.durationMins || a.scheduledTime || a.skipped) return null;
  const finishDate = parseIsoDate(a.loggedDate);
  if (!finishDate) return null;
  const [h,m] = a.completedAt.split(":").map(Number);
  const end = h * 60 + m;
  const start = end - a.durationMins;
  const previous = day !== a.loggedDate;
  if (previous && (start >= 0 || day !== toIsoDate(addDays(finishDate, -1)))) return null;
  const from = previous ? 1440 + start : Math.max(0, start);
  const durationMins = (previous ? 1440 : end) - from;
  if (durationMins <= 0 || from < 0) return null;
  const scheduledTime = [Math.floor(from / 60), from % 60].map(n => String(n).padStart(2,"0")).join(":");
  return { ...a, scheduledTime, durationMins };
}

export function completionReason(date: string, time?: string | null, late?: boolean) {
  return time ? (late ? "logged_late" : "logged_time") : "logged_day:" + date;
}
