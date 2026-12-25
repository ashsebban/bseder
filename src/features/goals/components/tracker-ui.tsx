import {
  CalendarDays,
  CheckCircle2,
  Circle,
  CircleMinus,
  CircleX,
  Clock3,
} from "lucide-react";
import type { Goal } from "../types/goal";
import type { Mark } from "../lib/history-edits";

export const field =
  "mt-1.5 block h-12 w-full min-w-0 max-w-full box-border appearance-none rounded-lg border border-line bg-surfaceMuted px-2 text-center text-base font-medium tabular-nums text-text focus:border-brand disabled:opacity-50 [&::-webkit-date-and-time-value]:m-0 [&::-webkit-date-and-time-value]:text-center [&::-webkit-date-and-time-value]:leading-[46px] [&::-webkit-inner-spin-button]:appearance-none";
export const secondary =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-2xl border border-line px-4 text-sm font-semibold text-text hover:bg-surfaceMuted disabled:opacity-40";
export const primary =
  "inline-flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-onBrand disabled:opacity-50";
export const statusIcons: Record<Mark, typeof Circle> = {
  done: CheckCircle2,
  missed: CircleX,
  exempt: CircleMinus,
  clear: Circle,
};
export function schedule(g: Goal) {
  if (g.id === "__pre_havdalah__") return "Saturday nights";
  if (g.id === "__pre_fast_days__") return "Public fasts · Hebrew year";
  if (g.programKey === "omer") return "49 nights";
  const cadence = g.cadence.charAt(0).toUpperCase() + g.cadence.slice(1);
  if (!g.activeDays?.length || g.activeDays.length >= 7) return cadence;
  return (
    cadence +
    " · " +
    (g.activeDays.join(",") === "Sun,Mon,Tue,Wed,Thu,Fri"
      ? "Sun–Fri"
      : g.activeDays.join(", "))
  );
}
function zman(s: string) {
  return s.includes(" ") ? s : s.replace(/([a-z])([A-Z])/g, "$1 $2");
}
export function Routine({ goal: g }: { goal: Goal }) {
  return (
    <div className="space-y-2.5 text-sm text-text-muted">
      <p className="flex items-center gap-2.5">
        <CalendarDays size={16} className="shrink-0" aria-hidden />
        {schedule(g)}
      </p>
      {(g.startsAt || g.expiresAt) && (
        <p className="flex items-center gap-2.5">
          <Clock3 className="shrink-0" size={16} aria-hidden />
          {g.startsAt && g.expiresAt
            ? zman(g.startsAt) + " – " + zman(g.expiresAt)
            : g.startsAt
              ? "Starts at " + zman(g.startsAt)
              : "Ends at " + zman(g.expiresAt!)}
        </p>
      )}
    </div>
  );
}
