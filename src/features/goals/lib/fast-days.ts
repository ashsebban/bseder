import { HebrewCalendar, HDate, flags } from "@hebcal/core";
import { toIsoDate } from "../../../lib/date";
import type { Goal } from "../types/goal";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";
import { isBinaryOccurrenceComplete } from "./goal-completion";

const cache = new Map<number, Map<string, string>>();

function fastDates(year: number) {
  const cached = cache.get(year);
  if (cached) return cached;
  const days = new Map<string, string>();
  for (const event of HebrewCalendar.calendar({ year, isHebrewYear: true })) {
    const mask = event.getFlags();
    if (!(mask & (flags.MAJOR_FAST | flags.MINOR_FAST)) || (mask & flags.EREV)) continue;
    // Count the observed day once. The firstborn fast is a separate observance.
    if (event.getDesc().startsWith("Erev ") || event.getDesc() === "Ta'anit Bechorot") continue;
    days.set(toIsoDate(event.getDate().greg()), event.render("en"));
  }
  cache.set(year, days);
  return days;
}

export function fastName(date: Date) {
  return fastDates(new HDate(date).getFullYear()).get(toIsoDate(date));
}

export function fastYearProgress(goal: Goal, assignments: DayAssignment[] = [], today: Date, ref = today) {
  const year = new HDate(ref).getFullYear();
  const now = toIsoDate(today);
  const days = Array.from(fastDates(year), ([date, name]) => ({
    date, name, done: date <= now && isBinaryOccurrenceComplete(goal, assignments, date),
  }));
  const done = days.filter(day => day.done).length;
  const missed = days.filter(day => !day.done && day.date < now).length;
  return { year, days, total: days.length, done, missed, elapsed: done + missed };
}
