// The explicit ESM entry also works in the CommonJS test build.
import { DailyLearning, HDate } from "@hebcal/core/dist/esm/index";
import { DailyRambam3Event } from "@hebcal/learning";
import type { Goal, GoalProgramKey } from "../types/goal";

type Passage = { label: string; url?: string };
type Reading = Passage & { parts?: Passage[] };
const readings = new Map<string, Reading | null>();

export function learningReading(key: GoalProgramKey | undefined, date: Date): Reading | null {
  if (!key || key === "omer" || !Number.isFinite(date.getTime())) return null;
  const id = key + toIsoDate(date);
  if (readings.has(id)) return readings.get(id) ?? null;
  const event = DailyLearning.lookup(key === "daf-yomi" ? "dafYomi" : key, new HDate(date), false);
  const reading = event ? {
    label: event.render("en").replace(/^(Daf Yomi|Dirshu Amud HaYomi|Daf HaYomi B'Halacha|Tanya): /, ""),
    url: event.url(),
    parts: event instanceof DailyRambam3Event && event.events.length > 1
      ? event.events.map(part => ({ label: part.render("en"), url: part.url() })) : undefined,
  } : null;
  if (readings.size >= 2048) readings.clear();
  readings.set(id, reading);
  return reading;
}

export function hasScheduledReading(key: GoalProgramKey | undefined, date: Date) {
  return !key || key === "omer" || !!learningReading(key, date);
}

export function getGoalProgramLabel(
  goal: Pick<Goal, "programKey" | "startDate" | "endDate">,
  date: Date,
): string | null {
  if (goal.programKey === "omer") return getOmerLabel(goal, date);
  return learningReading(goal.programKey, date)?.label ?? null;
}

function getOmerLabel(
  goal: Pick<Goal, "startDate" | "endDate">,
  date: Date,
): string | null {
  if (!goal.startDate) return null;

  const dateIso = toIsoDate(date);
  if (dateIso < goal.startDate) return null;
  if (goal.endDate && dateIso > goal.endDate) return null;

  const start = parseIsoDate(goal.startDate);
  if (!start) return null;

  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffMs = target.getTime() - start.getTime();
  const dayNumber = Math.floor(diffMs / 86_400_000) + 1;
  if (dayNumber < 1) return null;
  return `Day ${dayNumber} of Omer`;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}
