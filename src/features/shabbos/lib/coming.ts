import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { addDays, startOfDay, toIsoDate } from "@/lib/date";
import { mealsFor, type Meal } from "./plan";
import { getNextShabbos, type ShabbosBlock } from "./shabbos-times";

/** The Shabbos or Yom Tov being planned now: the day its plan is saved under, and its meals. Works without a location too. */
export function comingPlan(block: ShabbosBlock | null, now: Date): { lastDay: Date; date: string; meals: Meal[] } {
  const today = startOfDay(now), lastDay = block?.ends.date ?? addDays(today, 6 - today.getDay());
  return { lastDay, date: toIsoDate(lastDay), meals: mealsFor(block ? addDays(block.candles[0]!.date, 1) : lastDay, lastDay, !!block?.title.includes("Yom Kippur")) };
}
export const nextPlan = (now: Date, preferences: CalendarPreferences) => comingPlan(getNextShabbos(now, preferences), now);
