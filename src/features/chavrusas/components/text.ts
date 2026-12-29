import { formatClockTime } from "@/features/calendar/lib/time-format";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { dayText } from "@/lib/date";
import type { Slot } from "../lib/when";
import { daysBetween } from "../lib/when";

export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Shabbos"];
/** "Sun and Tue at 8pm", or "Sun 8pm, Tue 9pm" */
export function slotsText(slots: readonly Slot[], format: CalendarTimeFormat): string {
  const clock = (time: string) => formatClockTime(time, format)!;
  if (slots.length === 7 && new Set(slots.map(s => s.time)).size === 1) return `Every day at ${clock(slots[0]!.time)}`;
  if (new Set(slots.map(s => s.time)).size > 1) return slots.map(s => `${DAYS[s.day]} ${clock(s.time)}`).join(", ");
  const days = slots.map(s => DAYS[s.day]!);
  return `${days.length > 1 ? days.slice(0, -1).join(", ") + " and " + days.at(-1) : days[0]} at ${clock(slots[0]!.time)}`;
}
export function dayName(date: string, today: string): string {
  const away = daysBetween(today, date);
  return away === 0 ? "Today" : away === 1 ? "Tomorrow" : away === -1 ? "Yesterday" : dayText(date);
}
