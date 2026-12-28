"use client";

import { CalendarPlus, Check, Navigation, Star } from "lucide-react";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { cn } from "@/lib/cn";
import { milesText } from "@/lib/distance";
import { dayLabel, driveText, hasPassed, leaveText, nusachLabel, untilText } from "../lib/format";
import { isSelectableMinyan, pickMinyan } from "../lib/minyan-selection";
import { getPrayerLabel } from "../lib/prayer-detector";
import type { RouteInsight } from "../types/conditions";
import type { MinyanOccurrence, Prayer, ShulGroup } from "../types/minyan";

interface Props {
  group: ShulGroup;
  prayer: Prayer;
  isFavorite: boolean;
  addedKey: string | null;
  timeFormat: "12h" | "24h";
  dateOffset: number;
  route?: RouteInsight;
  arrivalBuffer: number;
  preferDriving: boolean;
  onOpen: () => void;
  onAdd: (minyan: MinyanOccurrence) => void;
}
export function ShulCard({ group, prayer, isFavorite, addedKey, timeFormat, dateOffset, route, arrivalBuffer, preferDriving, onOpen, onAdd }: Props) {
  const next = pickMinyan(group.occurrences, dateOffset);
  const passed = !!next && hasPassed(next, dateOffset);
  const soon = !!next && dateOffset === 0 && !passed && next.minutesUntil <= 10;
  const added = !!next && next.key === addedKey;
  const time = next && formatClockTime(next.time, timeFormat);
  // Only when it's time to think about leaving, and not for a shul around the corner.
  const leave = route && next && !passed && dateOffset === 0 && next.minutesUntil <= 90 && (preferDriving || group.distanceMiles >= 0.25) ? leaveText(next.minutesUntil, route.durationMinutes, arrivalBuffer) : null;
  return (
    <div data-shul={group.shulId} className="relative flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        {/* The button covers the whole row, so a tap anywhere on it opens the shul. */}
        <h3 className="flex items-center gap-1.5 text-sm font-semibold leading-snug text-text">
          {isFavorite && <Star className="h-3.5 w-3.5 shrink-0 fill-brand text-brand" aria-label="Saved" />}
          <button type="button" onClick={onOpen} className="min-w-0 break-words text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{group.shulName}</button>
        </h3>
        {next ? <p className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-lg font-bold tabular-nums", passed ? "text-text-muted" : "text-info")}>{time}</span>
          <span className={cn("text-xs font-semibold", soon ? "text-warning" : "text-text-muted")}>{untilText(next, dateOffset)}</span>
        </p> : <p className="text-xs text-text-muted">No {getPrayerLabel(prayer)} times listed {dateOffset >= -1 && dateOffset <= 1 ? dayLabel(dateOffset).toLowerCase() : "that day"}</p>}
        <p className="text-xs text-text-muted">{[milesText(group.distanceMiles), nusachLabel(group.nusach)].filter(Boolean).join(" · ")}</p>
        {leave && route && <p className={cn("mt-1 flex items-center gap-1.5 text-xs font-medium", leave === "too tight" ? "text-warning" : "text-info")}><Navigation className="h-3 w-3 shrink-0" aria-hidden="true" />{driveText(route)} · {leave}</p>}
      </div>
      {next && isSelectableMinyan(next, dateOffset) && <button type="button" onClick={() => onAdd(next)} disabled={added} aria-label={added ? "Minyan added" : `Add ${time} minyan`} title={added ? "Added" : "Add to calendar"}
        className={cn("relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", added ? "bg-success-soft text-success" : "bg-brand-soft text-brand")}>
        {added ? <Check className="h-5 w-5" aria-hidden="true" /> : <CalendarPlus className="h-5 w-5" aria-hidden="true" />}
      </button>}
    </div>
  );
}
