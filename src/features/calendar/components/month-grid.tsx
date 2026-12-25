import { useEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import { monthCellHebrewLabel,monthWeekEvents,monthObservanceKind,monthFestivalLane } from "@/features/calendar/lib/month-display";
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
  onOpenDetails: (date: Date) => void;
  compactHebrew?: boolean;
  highlightShabbos?: boolean;
  showHolidayLabels?: boolean;
  showProgress?: boolean;
}

export function MonthGrid({ month, onSelectDate, onDoubleClickDate, showOutsideMonthDays, weekStartsOn = 0, onOpenDetails, compactHebrew=true, highlightShabbos=true, showHolidayLabels=true, showProgress=true }: MonthGridProps) {
  const days=month.weeks.flatMap(week=>week.days);
  const selected = days.find(day=>day.isSelected);
  const clickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clickedIsoRef = useRef<string | null>(null);
  useEffect(() => () => { if(clickTimerRef.current) clearTimeout(clickTimerRef.current); }, []);
  const weekdayLabels = weekStartsOn === 1
    ? [...WEEKDAY_LABELS_FROM_SUN.slice(1), WEEKDAY_LABELS_FROM_SUN[0]]
    : WEEKDAY_LABELS_FROM_SUN;

  const saturdayColumn = weekdayLabels.indexOf("Sat") + 1;

  return (
    <div className="min-w-0">
      {/* Column headers */}
      <div className="grid grid-cols-7 border-b border-line/60 text-center">
        {weekdayLabels.map((weekday) => (
          <div
            key={weekday}
            className={cn("py-2.5 text-[11px] font-medium text-text-muted md:text-xs",highlightShabbos&&weekday==="Sat"&&"calendar-shabbos") }
          >
            {weekday}
          </div>
        ))}
      </div>

      {/* Day grid */}
      {month.weeks.map(week => {
        const festivals = showHolidayLabels
          ? monthFestivalLane(monthWeekEvents(week.days, showOutsideMonthDays))
          : [];
        return (
          <div key={week.key} className="relative border-b border-line/60">
            {/* The Shabbos column continues behind the ribbon, even on Monday-first calendars. */}
            {highlightShabbos && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-7">
                <span className="calendar-shabbos" style={{ gridColumn: saturdayColumn }} />
              </div>
            )}
            <div className="relative grid min-w-0 grid-cols-7">
              {week.days.map((day) => {
                const showMeta = showOutsideMonthDays || day.inCurrentPeriod;
                const meta = day.metadata;
                const timeSlots = showMeta ? buildCalendarMetaPills(meta, { candleLabel: "Light" }) : [];
                const progress = showMeta ? meta?.progress : undefined;
                const hasProgress = !!(showProgress && progress && progress.total > 0);
                const completedPct = hasProgress ? (progress!.completed / progress!.total) * 100 : 0;
                const missedPct = hasProgress && progress!.missed ? (progress!.missed / progress!.total) * 100 : 0;
                const allDone = hasProgress && progress!.completed >= progress!.total;

                // Primary label: holiday first, then parsha (only if no holiday)
                const eventLabel = showMeta
                  ? (meta?.holidays?.[0] ?? meta?.parsha ?? null)
                  : null;
                const rosh=showHolidayLabels&&showMeta&&meta?.holidays?.some(h=>/^Rosh Chodesh/i.test(h));
                const kinds=showHolidayLabels&&showMeta?(meta?.holidays??[]).map(monthObservanceKind):[];
                const fast=kinds.includes("fast");
                const minor=kinds.includes("minor")||kinds.includes("eve");
                const isParsha = !meta?.holidays?.[0] && !!meta?.parsha;

                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={!showMeta}
                    aria-pressed={day.isSelected}
                    aria-current={day.isToday?"date":undefined}
                    aria-label={[day.date.toLocaleDateString("en-US", { dateStyle: "full" }), meta?.hebrewDateLabel, ...(meta?.holidays??[]),meta?.parsha,progress&&progress.total>0?progress.completed+" of "+progress.total+" goals complete"+(progress.missed?", "+progress.missed+" missed":""):null, ...timeSlots.map(slot => `${slot.label} ${slot.time}`)].filter(Boolean).join(", ")}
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
                      "group relative flex min-h-[66px] min-w-0 flex-col items-center px-0.5 py-1.5 text-center transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand md:min-h-[110px] md:items-stretch md:px-3 md:py-2.5 md:text-left",
                      day.isSelected && "isolate md:rounded-lg md:bg-brand-soft md:ring-1 md:ring-inset md:ring-brand/30",
                      showMeta && !day.isSelected && "hover:bg-surfaceMuted",
                      !showMeta && "cursor-default",
                    )}
                  >
                    {day.isSelected && (
                      <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] -z-10 rounded-lg bg-brand-soft ring-1 ring-inset ring-brand/40 md:hidden" />
                    )}
                    {/* ── Top row: day number + time pills ── */}
                    <div className="flex w-full min-w-0 flex-col items-center justify-between gap-0.5 md:flex-row md:flex-wrap md:items-start md:gap-1">
                      {/* Day number + Hebrew date stacked */}
                      <div className="flex w-full min-w-0 flex-col items-center md:w-auto md:items-start">
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base md:h-8 md:w-8 md:text-lg font-semibold tabular-nums leading-none",
                            day.isToday && day.inCurrentPeriod
                              ? "bg-brand text-onBrand theme-date-selected"
                              : day.inCurrentPeriod
                                ? "text-text"
                                : "text-text-subtle",
                            !showOutsideMonthDays && !day.inCurrentPeriod && "invisible",
                          )}
                        >
                          {day.dayNumber}
                        </div>
                        {showMeta && meta?.hebrewDateLabel && (
                          <p lang="he" dir="rtl" className={cn("mt-0.5 w-full px-[3px] text-center text-[11px] leading-[14px] [overflow-wrap:anywhere] md:mt-1 md:px-0 md:text-left md:text-xs",rosh?"font-semibold text-brand":"text-text-muted")}>
                            <span className="whitespace-pre-line md:hidden">
                              {compactHebrew
                                ? monthCellHebrewLabel(days, days.indexOf(day), showOutsideMonthDays)
                                : meta.hebrewDateLabel.trim().replace(/\s+/, "\n")}
                            </span>
                            <span className="hidden md:inline">{meta.hebrewDateLabel}</span>
                          </p>
                        )}
                      </div>

                      {/* Time pills — stacked, compact */}
                      <CalendarMetaPills interactive={false} pills={timeSlots} density="compact" orientation="vertical" align="end" className="hidden md:ml-auto md:flex" />
                    </div>

                    {/* ── Event label: holiday primary, parsha secondary ── */}
                    {eventLabel && (showHolidayLabels||isParsha) && (
                      <p
                        className={cn(
                          "mt-1 hidden break-words text-xs leading-tight md:mt-2 md:block",
                          isParsha ? "text-text-muted font-medium" : "calendar-festival-label font-medium",
                        )}
                      >
                        {eventLabel}
                      </p>
                    )}
                    {!isParsha && meta?.parsha && showMeta && (
                      <p className="mt-0.5 hidden truncate text-[11px] font-medium leading-tight text-brand/60 md:block">
                        {meta.parsha}
                      </p>
                    )}

                    {/* ── Progress bar — thin, anchored to bottom ── */}
                    <div aria-hidden="true" className="relative mt-auto flex h-3 w-full shrink-0 items-center justify-center md:contents">
                      {minor && <span className="calendar-observance-minor absolute left-px h-[5px] w-[5px] rounded-full md:hidden" />}
                      {fast && <span className="calendar-observance-fast absolute right-px h-[5px] w-[5px] rotate-45 rounded-[1px] md:hidden" />}
                      {hasProgress && (completedPct>0||missedPct>0||day.isSelected) && (
                        <div aria-hidden="true" className="w-5 max-w-[52%] md:mt-auto md:w-10 md:max-w-full md:pt-2.5">
                          {completedPct===0&&missedPct===0?<div className="mx-auto h-[2px] w-2 rounded-full calendar-progress-track md:w-full"/>:<SegmentedProgressBar
                            segments={
                              allDone
                                ? [{ key: "done", widthPct: 100, className: "calendar-progress-done" }]
                                : completedPct === 0 && missedPct === 0
                                  ? [{ key: "planned", widthPct: 100, className: "calendar-progress-track" }]
                                  : [
                                      { key: "done", widthPct: completedPct, className: "calendar-progress-done" },
                                      { key: "missed", widthPct: missedPct, className: "calendar-progress-missed" },
                                    ]
                            }
                            heightClassName="h-[3px]" trackClassName="calendar-progress-track"
                          />}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {festivals.length > 0 && (
              <div className="relative grid grid-cols-7 items-center pb-1.5 md:hidden">
                {festivals.map(event => (
                  <span
                    key={event.label + "-" + event.start}
                    title={event.label}
                    style={{ gridColumn: (event.start + 1) + " / " + (event.end + 2) }}
                    className="calendar-festival-ribbon mx-[3px] min-w-0 truncate rounded-md px-0.5 py-0.5 text-center text-[11px] font-semibold leading-4"
                  >
                    {event.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
      {selected&&<div className="px-3 py-2 md:flex md:items-center md:gap-2 md:px-4">
        <button type="button" onClick={()=>onOpenDetails(selected.date)} className="block min-h-11 w-full min-w-0 rounded-lg text-left md:w-auto md:flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <span className="block text-sm font-semibold text-text">{selected.date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</span>
          {selected.metadata?.hebrewDateLabel&&<span lang="he" dir="rtl" className="mt-0.5 block w-fit text-xs text-text-muted">{selected.metadata.hebrewDateLabel}</span>}
          <span className="mt-0.5 block break-words text-xs leading-relaxed text-text-muted">{[selected.metadata?.holidays?.join(" · "),selected.metadata?.parsha,selected.metadata?.progress?.total?selected.metadata.progress.completed+" of "+selected.metadata.progress.total+" goals complete":null].filter(Boolean).join(" · ")||"Day details"}</span>
        </button>
        <button type="button" onClick={()=>onDoubleClickDate(selected.date)} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-sm font-semibold text-brand md:px-2">View day<ChevronRight className="h-4 w-4"/></button>
      </div>}
    </div>
  );
}
