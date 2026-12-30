import { addDays, parseIsoDate, startOfDay, toIsoDate } from "../../../lib/date";
import { DAY_KEYS } from "./goal-applicability";
import { getGoalProgramLabel, learningReading } from "./goal-programs";
import type { Goal } from "../types/goal";

export interface DailyBacklogEntry {
  date: string;
  label?: string;
  parts?: { label: string; url?: string }[];
}

export function isDailyBinaryBacklogGoal(goal: Goal): boolean {
  const carryover = goal.carryover ?? (goal.ifUnfinished === "backlog" ? "backlog" : "drop");
  return goal.cadence === "daily" && goal.type === "binary" && carryover === "backlog";
}

export function getDailyBacklogEntries(goal: Goal, referenceDate: Date): DailyBacklogEntry[] {
  if (!isDailyBinaryBacklogGoal(goal)) return [];

  const completedDates = new Set(goal.completedDates ?? []);
  const activeDays = goal.activeDays ?? DAY_KEYS;
  const refDay = startOfDay(referenceDate);
  const start = goal.startDate ? parseIsoDate(goal.startDate) : refDay;
  if (!start) return [];

  const lastRelevantDate = goal.endDate
    ? parseIsoDate(goal.endDate) ?? addDays(refDay, -1)
    : addDays(refDay, -1);
  const end = startOfDay(lastRelevantDate);
  if (start > end) return [];

  const entries: DailyBacklogEntry[] = [];
  for (let cursor = start; cursor <= end; cursor = addDays(cursor, 1)) {
    const isoDate = toIsoDate(cursor);
    const dayKey = DAY_KEYS[cursor.getDay()];
    if (!activeDays.includes(dayKey) || goal.excludes?.individual?.includes("date:"+isoDate) || completedDates.has(isoDate)) {
      continue;
    }
    const reading = learningReading(goal.programKey, cursor);
    if (goal.programKey && goal.programKey !== "omer" && !reading) continue;
    entries.push({
      ...(reading && { parts: reading.parts ?? [reading] }),
      date: isoDate,
      label: getGoalProgramLabel(goal, cursor) ?? undefined,
    });
  }

  return entries;
}
