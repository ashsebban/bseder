import type { MinyanOccurrence } from "../types/minyan";
import type { RouteInsight } from "../types/conditions";

const NUSACH: Record<string, string> = { ashkenaz: "Ashkenaz", sfard: "Sfard", sephardi: "Sephardi", chabad: "Chabad", temanim: "Temanim" };
/** Empty when the shul didn't say. */
export const nusachLabel = (nusach: string) => nusach === "custom" ? "" : NUSACH[nusach] ?? nusach;

/** "20 min", "4h", "4h 10m" */
export function durationText(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${rest}m` : ""}`;
}
/** A minyan counts as there to catch until five minutes in. */
export const hasPassed = (minyan: Pick<MinyanOccurrence, "minutesUntil">, dateOffset: number) => dateOffset === 0 && minyan.minutesUntil < -5;
/** "in 20 min". Empty on other days. */
export function untilText(minyan: Pick<MinyanOccurrence, "minutesUntil">, dateOffset: number): string {
  if (dateOffset !== 0) return "";
  if (hasPassed(minyan, dateOffset)) return "passed";
  return minyan.minutesUntil <= 0 ? "now" : `in ${durationText(minyan.minutesUntil)}`;
}
export const driveText = (route: Pick<RouteInsight, "durationMinutes" | "provider">) => `${Math.max(1, route.durationMinutes)} min drive${route.provider === "estimate" ? " est." : ""}`;
/** `buffer` is the extra time someone asked for in Settings. */
export function leaveText(minutesUntil: number, driveMinutes: number, buffer = 2): string {
  if (minutesUntil - driveMinutes < -2) return "too tight";
  const leaveIn = minutesUntil - driveMinutes - buffer;
  return leaveIn <= 0 ? "leave now" : `leave in ${durationText(leaveIn)}`;
}
export function dayLabel(dateOffset: number, today = new Date()): string {
  const near: Record<number, string> = { [-1]: "Yesterday", 0: "Today", 1: "Tomorrow" };
  if (near[dateOffset]) return near[dateOffset];
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + dateOffset).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}
