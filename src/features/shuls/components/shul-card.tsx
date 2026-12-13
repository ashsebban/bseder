"use client";

import { Check, Navigation, CalendarPlus, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import type { MinyanOccurrence, Prayer, ShulGroup } from "@/features/shuls/types/minyan";
import type { RouteInsight } from "@/features/shuls/types/conditions";
import { getPrayerLabel } from "@/features/shuls/lib/prayer-detector";

const NUSACH_LABELS: Record<string, string> = {
  ashkenaz: "Ashkenaz",
  sfard: "Sfard",
  sephardi: "Sephardi",
  chabad: "Chabad",
  temanim: "Temanim",
  custom: "Not specified",
};

export function formatTime(hhmm: string, timeFormat: "12h" | "24h"): string {
  const [hour, minute] = hhmm.split(":").map(Number);
  if (timeFormat === "12h") {
    const period = (hour ?? 0) >= 12 ? "PM" : "AM";
    const h12 = (hour ?? 0) % 12 || 12;
    return `${h12}:${(minute ?? 0).toString().padStart(2, "0")} ${period}`;
  }
  return hhmm;
}

function parseTimeMins(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function formatUntil(minutes: number): string {
  if (minutes <= 0) return "now";
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `in ${hours}h` : `in ${hours}h ${remainder}m`;
}

function formatDistance(distance: number): string {
  return distance < 0.1 ? "< 0.1 mi" : `${distance.toFixed(2)} mi`;
}

function formatDriveMinutes(minutes: number): string {
  return minutes <= 1 ? "1 min drive" : `${minutes} min drive`;
}

function formatLeaveHint(occurrence: MinyanOccurrence, route: RouteInsight, bufferMins=2): string {
  const leaveIn = occurrence.minutesUntil - route.durationMinutes - bufferMins;
  const arrivalMargin = occurrence.minutesUntil - route.durationMinutes;

  if (arrivalMargin < -2) return "too tight";
  if (leaveIn <= 0) return "leave now";
  if (leaveIn < 60) return `leave in ${leaveIn} min`;
  const hours = Math.floor(leaveIn / 60);
  const mins = leaveIn % 60;
  return mins === 0 ? `leave in ${hours}h` : `leave in ${hours}h ${mins}m`;
}

function formatOccurrenceStatus(occurrence: MinyanOccurrence, dateOffset: number): string | null {
  if (dateOffset !== 0) return null;
  if (occurrence.minutesUntil < -5) return "passed";
  return formatUntil(occurrence.minutesUntil);
}

export function canAddOccurrence(occurrence: MinyanOccurrence, dateOffset: number): boolean {
  return dateOffset >= 0 && (dateOffset !== 0 || occurrence.minutesUntil >= -5);
}

function isPassed(occurrence: MinyanOccurrence | undefined, dateOffset: number): boolean {
  return Boolean(occurrence && dateOffset === 0 && occurrence.minutesUntil < -5);
}

function statusClassName(occurrence: MinyanOccurrence, dateOffset: number): string {
  if (isPassed(occurrence, dateOffset)) return "text-slate-400";
  if (dateOffset === 0 && occurrence.minutesUntil <= 10) return "text-amber-600";
  return "text-slate-500";
}

interface ShulCardProps {
  group: ShulGroup;
  position: number;
  activePrayer: Prayer;
  expanded: boolean;
  isFav: boolean;
  addedKeys: Set<string>;
  timeFormat: "12h" | "24h";
  dateOffset: number;
  routeInsight?: RouteInsight;
  arrivalBuffer?:number;
  preferDriving?:boolean;
  onExpand: () => void;
  onCollapse: () => void;
  onAdd: (occurrence: MinyanOccurrence) => void;
  onToggleFav: () => void;
}

export function ShulCard({
  group,
  position,
  activePrayer,
  expanded,
  isFav,
  addedKeys,
  timeFormat,
  dateOffset,
  routeInsight,
  arrivalBuffer=2,preferDriving=false,
  onExpand,
  onCollapse,
  onAdd,
}: ShulCardProps) {
  const dateLabel = dateOffset === 0 ? "today" : dateOffset === 1 ? "tomorrow" : dateOffset === -1 ? "yesterday" : "that day";
  const chronological = [...group.occurrences].sort((a, b) => parseTimeMins(a.time) - parseTimeMins(b.time));
  const upcoming = chronological.filter((occurrence) => occurrence.minutesUntil >= -5);
  const mostRecentPassed = [...chronological].reverse().find((occurrence) => occurrence.minutesUntil < -5);
  const next = upcoming[0] ?? (dateOffset === 0 ? mostRecentPassed : chronological[0]);
  const nextStatus = next ? formatOccurrenceStatus(next, dateOffset) : null;
  const canAddNext = next ? canAddOccurrence(next, dateOffset) : false;
  const nextWasAdded = next ? addedKeys.has(next.key) : false;
  const routeHint = next && routeInsight && !isPassed(next, dateOffset)
    ? {
        drive: formatDriveMinutes(routeInsight.durationMinutes),
        leave: formatLeaveHint(next, routeInsight,arrivalBuffer),
        estimated: routeInsight.provider === "estimate",
      }
    : null;

  const showRouteHint=!!(routeHint&&next&&(expanded||(dateOffset===0&&next.minutesUntil<=90&&(preferDriving||group.distanceMiles>=0.25))));
  return (
    <div
      className={cn(
        "border-b border-slate-100 bg-white transition-colors last:border-0",
        expanded ? "shadow-[inset_3px_0_0_rgb(var(--color-brand))]" : "hover:bg-slate-50/80",
      )}
      data-shul={group.shulId}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={expanded ? onCollapse : onExpand}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (expanded) onCollapse();
            else onExpand();
          }
        }}
        className={cn(
          "grid w-full cursor-pointer grid-cols-[minmax(0,1fr),auto] items-center gap-2 px-3 py-2 text-left",
          expanded && "bg-brand/[0.035]",
        )}
      >
        <span
          className={cn(
            "hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold tabular-nums",
            expanded
              ? "bg-brand text-white shadow-sm"
              : isFav
                ? "border border-amber-200 bg-amber-50 text-amber-700"
                : "bg-slate-100 text-slate-500",
          )}
        >
          {position}
        </span>

        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            {isFav && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" aria-hidden="true" />}
            <p className={cn("break-words text-sm font-semibold leading-5", expanded ? "text-brand" : "text-slate-800")}>
              {group.shulName}
            </p>
          </div>

          {next ? (
            <p className="mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs leading-4 text-slate-500">
              <span
                className={cn(
                  "text-base font-bold tabular-nums",
                  isPassed(next, dateOffset) ? "text-slate-400" : "text-brand",
                )}
              >
                {formatTime(next.time, timeFormat)}
              </span>
              {nextStatus && (
                <span className={cn("font-semibold", statusClassName(next, dateOffset))}>
                  {nextStatus}
                </span>
              )}
              <span className="w-full text-xs font-normal text-slate-500">{formatDistance(group.distanceMiles)}{group.nusach!=="custom"?" · "+(NUSACH_LABELS[group.nusach]??group.nusach):""}</span>
            </p>
          ) : (
            <p className="mt-0.5 break-words text-xs leading-4 md:truncate md:text-[11.5px] text-slate-400">
              No {getPrayerLabel(activePrayer)} times listed {dateLabel}
              <span className="ml-1.5">/ {formatDistance(group.distanceMiles)}</span>
            </p>
          )}
          {!expanded && showRouteHint && routeHint && (
            <p
              className={cn(
                "mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold leading-4",
                routeHint.leave === "too tight" ? "text-amber-700" : routeHint.leave === "leave now" ? "text-brand" : "text-slate-500",
              )}
            >
              <Navigation className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{routeHint.drive}{routeHint.estimated ? " est." : ""}</span>
              <span className="text-slate-300">/</span>
              <span>{routeHint.leave}</span>
            </p>
          )}
        </div>

        {!expanded && next && canAddNext && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAdd(next);
            }}
            disabled={nextWasAdded}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25",
              nextWasAdded
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-transparent bg-brand/[0.07] text-brand hover:bg-brand/[0.12]",
            )}
            aria-label={nextWasAdded ? "Minyan added" : `Add ${formatTime(next.time, timeFormat)} minyan`}
            title={nextWasAdded ? "Added" : "Add to calendar"}
          >
            {nextWasAdded ? <Check className="h-4 w-4" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />}<span className="sr-only">{nextWasAdded?"Added":"Add to calendar"}</span>
          </button>
        )}
      </div>

    </div>
  );
}
