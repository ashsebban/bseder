import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import type { CalendarMonth } from "@/features/calendar/types/calendar";
import { CalendarMetaPills, buildCalendarMetaPills } from "@/features/planner/components/calendar-meta-pills";
import { SegmentedProgressBar } from "@/features/planner/components/segmented-progress-bar";

const WEEKDAY_LABELS_FROM_SUN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface MonthGridProps {
  month: CalendarMonth;
  onSelectDate: (date: Date) => void;
  onDoubleClickDate: (date: Date) => void;
  showOutsideMonthDays: boolean;
  weekStartsOn?: 0 | 1;
}

export function MonthGrid({ month, onSelectDate, onDoubleClickDate, showOutsideMonthDays, weekStartsOn = 0 }: MonthGridProps) {
  const days = month.weeks.flatMap((week) => week.days);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickedIsoRef = useRef<string | null>(null);
  useEffect(() => () => { if(clickTimerRef.current) clearTimeout(clickTimerRef.current); }, []);
  const weekdayLabels = weekStartsOn === 1
    ? [...WEEKDAY_LABELS_FROM_SUN.slice(1), WEEKDAY_LABELS_FROM_SUN[0]]
    : WEEKDAY_LABELS_FROM_SUN;

  return (
    <div className="space-y-2">
      {/* Column headers */}
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {weekdayLabels.map((weekday) => (
          <div
            key={weekday}
            className="py-1 text-[10px] font-bold uppercase tracking-normal text-slate-400 md:tracking-[0.18em]"
          >
            {weekday}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid min-w-0 grid-cols-7 gap-1 md:gap-2.5">
        {days.map((day) => {
          const showMeta = showOutsideMonthDays || day.inCurrentPeriod;
          const meta = day.metadata;
          const timeSlots = showMeta ? buildCalendarMetaPills(meta, { candleLabel: "Light" }) : [];
          const progress = showMeta ? meta?.progress : undefined;
          const hasProgress = !!(progress && progress.total > 0);
          const completedPct = hasProgress ? (progress!.completed / progress!.total) * 100 : 0;
          const missedPct = hasProgress && progress!.missed ? (progress!.missed / progress!.total) * 100 : 0;
          const allDone = hasProgress && progress!.completed >= progress!.total;

          // Primary label: holiday first, then parsha (only if no holiday)
          const eventLabel = showMeta
            ? (meta?.holidays?.[0] ?? meta?.parsha ?? null)
            : null;
          const isParsha = !meta?.holidays?.[0] && !!meta?.parsha;

          return (
            <button
              key={day.iso}
              type="button"
              aria-label={[day.date.toLocaleDateString("en-US", { dateStyle: "full" }), meta?.hebrewDateLabel, eventLabel, ...timeSlots.map(slot => `${slot.label} ${slot.time}`)].filter(Boolean).join(", ")}
              onClick={() => {
                if (window.matchMedia("(pointer: coarse)").matches) { onSelectDate(day.date); return; }
                if (clickTimerRef.current) {
                  clearTimeout(clickTimerRef.current);
                  clickTimerRef.current = null;
                  if (clickedIsoRef.current === day.iso) { clickedIsoRef.current = null; onDoubleClickDate(day.date); return; }
                }
                clickedIsoRef.current = day.iso;
                clickTimerRef.current = setTimeout(() => {
                  clickTimerRef.current = null;
                  clickedIsoRef.current = null;
                  onSelectDate(day.date);
                }, 250);
              }}
              className={cn(
                "group flex min-h-[3.8rem] min-w-0 flex-col items-center rounded-lg border p-1 text-left md:min-h-[7.5rem] md:items-stretch md:rounded-xl md:p-3 transition-all duration-150",
                // Default in-period
                !day.isSelected && day.inCurrentPeriod &&
                  "border-slate-200/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:border-brand/30 hover:shadow-[0_3px_10px_rgba(0,0,0,0.08)]",
                // Today (not selected)
                day.isToday && !day.isSelected && "border-brand/30",
                // Selected
                day.isSelected &&
                  "border-brand/40 bg-brand-soft shadow-[0_2px_10px_rgba(0,0,0,0.07)] ring-1 ring-brand/20",
                // Outside month
                !day.inCurrentPeriod && "border-slate-100/60 bg-slate-50/40 shadow-none",
                !showOutsideMonthDays && !day.inCurrentPeriod && "pointer-events-none opacity-25",
              )}
            >
              {/* ── Top row: day number + time pills ── */}
              <div className="flex w-full min-w-0 flex-col items-center justify-between gap-0.5 md:flex-row md:items-start md:gap-1">
                {/* Day number + Hebrew date stacked */}
                <div>
                  <div
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm md:h-8 md:w-8 md:text-[1.3rem] font-black leading-none",
                      day.isToday && day.inCurrentPeriod
                        ? "bg-brand text-white"
                        : day.inCurrentPeriod
                          ? "text-slate-900"
                          : "text-slate-400/50",
                      !showOutsideMonthDays && !day.inCurrentPeriod && "invisible",
                    )}
                  >
                    {day.dayNumber}
                  </div>
                  {showMeta && meta?.hebrewDateLabel && (
                    <p className="mt-1 text-center text-[9px] font-semibold leading-tight text-slate-500 md:whitespace-nowrap md:text-left md:text-[10px] md:leading-none">
                      {meta.hebrewDateLabel}
                    </p>
                  )}
                </div>

                {/* Time pills — stacked, compact */}
                <CalendarMetaPills pills={timeSlots} density="compact" orientation="vertical" align="end" className="hidden md:flex" />
              </div>

              {/* ── Event label: holiday primary, parsha secondary ── */}
              {eventLabel && (
                <p
                  className={cn(
                    "mt-1 hidden truncate text-[11px] leading-tight md:mt-2 md:block",
                    isParsha ? "text-brand/70 font-medium" : "text-slate-700 font-semibold",
                  )}
                >
                  {eventLabel}
                </p>
              )}
              {!isParsha && meta?.parsha && showMeta && (
                <p className="mt-0.5 hidden truncate text-[10px] font-medium leading-tight text-brand/60 md:block">
                  {meta.parsha}
                </p>
              )}

              {(eventLabel || timeSlots.length > 0) && <span className="mt-1 h-1.5 w-1.5 rounded-full bg-brand md:hidden" aria-hidden="true" />}
              {/* ── Progress bar — thin, anchored to bottom ── */}
              {hasProgress && (
                <div className="mt-auto w-full pt-1 md:pt-2.5">
                  <SegmentedProgressBar
                    segments={
                      allDone
                        ? [{ key: "done", widthPct: 100, className: "bg-success" }]
                        : completedPct === 0 && missedPct === 0
                          ? [{ key: "planned", widthPct: 100, className: "bg-planned" }]
                          : [
                              { key: "done", widthPct: completedPct, className: "bg-success" },
                              { key: "missed", widthPct: missedPct, className: "bg-penalty" },
                            ]
                    }
                    heightClassName="h-[4px]"
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-1 py-1 text-[10px] text-slate-600 md:hidden"><span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-brand"/>Jewish date/event</span><span className="flex items-center gap-1"><span className="h-1 w-3 rounded-full bg-success"/>Done</span><span className="flex items-center gap-1"><span className="h-1 w-3 rounded-full bg-planned"/>Planned</span><span className="flex items-center gap-1"><span className="h-1 w-3 rounded-full bg-penalty"/>Missed</span></div>
    </div>
  );
}
