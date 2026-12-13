"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useDroppable, useDraggable } from "@dnd-kit/core";
import { Settings, X, ChevronDown, MapPin, Sun, Pencil, NotebookPen, Quote, ListChecks } from "lucide-react";
import { cn } from "@/lib/cn";
import { toIsoDate, todayIso, addDays } from "@/lib/date";
import type { CalendarDayMetadata } from "@/features/calendar/types/calendar";
import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import {
  buildGoalOccurrencesForDate,
  sortGoalOccurrences,
  type GoalOccurrence,
} from "@/features/calendar/lib/goal-occurrences";
import { EditableGoalTitle } from "@/features/calendar/components/goal-list-row";
import { Checkbox } from "@/components/ui/checkbox";
import { isPrebuiltGoal } from "@/features/goals/lib/prebuilt-goals";
import type { DayZmanim } from "@/features/calendar/lib/zmanim";
import { getZmanDisplayTimes, getZmanDisplayPeriods, zmanDisplayLabel, formatZmanTime } from "@/features/calendar/lib/zmanim";
import { getGoalTimeStateForNow, type GoalTimeWindowBand } from "@/features/calendar/lib/goal-time-window";
import { formatHourLabel, formatMinutesAsTime, formatClockTime, parseHHMM } from "@/features/calendar/lib/time-format";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { CalendarMetaPills, buildCalendarMetaPills } from "@/features/planner/components/calendar-meta-pills";
import { CompletionBanner, CompletionCount } from "@/features/planner/components/completion-status";
import { InlineAddTask, TaskListEmptyState } from "@/features/planner/components/inline-add-task";
import { getDailyBacklogEntries, type DailyBacklogEntry } from "@/features/goals/lib/daily-backlog";
import { OccurrenceItem } from "@/features/planner/components/occurrence-item";
import { DayScratchpad } from "@/features/calendar/components/day-scratchpad";
import { getDailyEncouragement } from "@/features/goals/lib/encouragement-catalog";
import type { TimelineDragPreview } from "@/features/calendar/lib/timeline-drag";

interface DayFocusProps {
  date: Date;
  relativeLabel: string;
  goals: Goal[];
  dayAssignments: DayAssignment[];
  metadata?: CalendarDayMetadata;
  onToggleDate: (goalId: string, isoDate: string, source?: "checklist") => void;
  onToggleAssignment: (id: string) => void;
  onRemoveAssignment: (assignmentId: string) => void;
  onUnscheduleAssignment: (assignmentId: string) => void;
  onAddTask: (title: string, isoDate: string) => void;
  onNavigateToDate: (date: Date) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  zmanim?: DayZmanim;
  timeFormat?: CalendarTimeFormat;
  timelineSnapMins: number;
  timelineDefaultDurationMins: number;
  onTimelinePreferenceChange: (key: "timelineSnapMins" | "timelineDefaultDurationMins", value: number) => void;
  onSetDuration: (assignmentId: string, durationMins: number) => void;
  onOpenSchedule?: (assignmentId?: string) => void;
  onAddAtTime?: (time: string) => void;
  focusAssignmentId?: string | null;
  goalOrder?: string[];
  onReorderGoals?: (prevIds: string[], newIds: string[]) => void;
  missedBehavior?: "punish" | "forgive";
  activeDragWindowBands?: GoalTimeWindowBand[];
  timelinePreview?: TimelineDragPreview | null;
  dragNotice?: string;
}

// ─── Timeline constants ───────────────────────────────────────────────────────
const TIMELINE_START_HOUR = 0;
const TIMELINE_TOTAL_HOURS = 24;
const PX_PER_HOUR = 60;                // 1px = 1 min
const TOTAL_HEIGHT_PX = TIMELINE_TOTAL_HOURS * 60; // 1440px (midnight–midnight)
const LEFT_GUTTER = 52;           // 4px zmanim stripe + 40px labels + 8px gap
const MIN_EVENT_HEIGHT_PX = 20;

const HOURS = Array.from({ length: TIMELINE_TOTAL_HOURS }, (_, i) => i + TIMELINE_START_HOUR); // 0–23

// ─── Helpers ──────────────────────────────────────────────────────────────────
function nowTime(): string {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}`;
}

interface EventLayout { colIdx: number; totalCols: number; }

function layoutEvents(
  events: { id: string; startMins: number; endMins: number }[],
): Map<string, EventLayout> {
  // Sort by start time; on tie put longer events first
  const sorted = [...events].sort((a, b) =>
    a.startMins !== b.startMins
      ? a.startMins - b.startMins
      : (b.endMins - b.startMins) - (a.endMins - a.startMins),
  );

  // Greedy column assignment
  const colEnds: number[] = []; // last endMins for each column
  const colAssign = new Map<string, number>();
  for (const ev of sorted) {
    let col = colEnds.findIndex((end) => end <= ev.startMins);
    if (col === -1) col = colEnds.length;
    colEnds[col] = ev.endMins;
    colAssign.set(ev.id, col);
  }

  // Second pass: totalCols = how many columns overlap this event
  const result = new Map<string, EventLayout>();
  for (const ev of sorted) {
    const col = colAssign.get(ev.id) ?? 0;
    let maxCol = col;
    for (const other of sorted) {
      if (other.id === ev.id) continue;
      const overlaps = other.startMins < ev.endMins && other.endMins > ev.startMins;
      if (overlaps) maxCol = Math.max(maxCol, colAssign.get(other.id) ?? 0);
    }
    result.set(ev.id, { colIdx: col, totalCols: maxCol + 1 });
  }
  return result;
}

// ─── Minor grid lines ─────────────────────────────────────────────────────────
function MinorGridLines({ snapMins }: { snapMins: number }) {
  if (snapMins >= 60) return null;
  const lines: { offset: number; is30: boolean }[] = [];
  const totalMins = TIMELINE_TOTAL_HOURS * 60;
  for (let m = 0; m < totalMins; m += snapMins) {
    if (m % 60 === 0) continue; // skip whole hours (handled by main lines)
    lines.push({ offset: m, is30: m % 30 === 0 });
  }
  return (
    <>
      {lines.map(({ offset, is30 }) => (
        <div
          key={offset}
          className="absolute pointer-events-none"
          style={{
            left: LEFT_GUTTER,
            right: 0,
            top: offset,
            borderTop: `1px solid ${is30 ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.07)"}`,
          }}
        />
      ))}
    </>
  );
}

// ─── Drop slot ────────────────────────────────────────────────────────────────
function DropSlot({ minutesFromStart, snapMins, onAddAtTime }: { minutesFromStart: number; snapMins: number; onAddAtTime?: (time: string) => void }) {
  const { setNodeRef } = useDroppable({ id: `time-slot:${minutesFromStart}` });
  return (
    <div
      ref={setNodeRef}
      onClick={() => { if (onAddAtTime && window.matchMedia("(max-width: 767px)").matches) onAddAtTime(`${String(Math.floor(minutesFromStart / 60)).padStart(2,"0")}:${String(minutesFromStart % 60).padStart(2,"0")}`); }}
      className="absolute z-0"
      style={{
        left: LEFT_GUTTER,
        right: 0,
        top: minutesFromStart,
        height: snapMins,
      }}
    />
  );
}

// ─── Event block ──────────────────────────────────────────────────────────────
function EventBlock({
  assignment,
  goal,
  colIdx,
  totalCols,
  defaultDurationMins,
  snapMins,
  timeFormat,
  onToggle,
  onUnschedule,
  onSetDuration,
  onRenameGoal,
  onOpenSchedule,
  focused,
}: {
  assignment: DayAssignment;
  goal: Goal;
  colIdx: number;
  totalCols: number;
  defaultDurationMins: number;
  snapMins: number;
  timeFormat: "12h" | "24h";
  onToggle: (id: string) => void;
  onUnschedule: (id: string) => void;
  onSetDuration: (id: string, mins: number) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  onOpenSchedule?: (id: string) => void;
  focused?: boolean;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `timeline:${assignment.id}`,
  });

  // Live resize preview (px delta while dragging resize handle)
  const [resizeDeltaPx, setResizeDeltaPx] = useState(0);
  const isResizingRef = useRef(false);

  const startMins = parseHHMM(assignment.scheduledTime ?? "00:00");
  const baseDuration = assignment.durationMins ?? defaultDurationMins;
  // Apply live preview: snap delta to grid, convert px → mins (1px = 1min)
  const previewDuration = isResizingRef.current
    ? Math.max(snapMins, Math.round((baseDuration + resizeDeltaPx) / snapMins) * snapMins)
    : baseDuration;
  const topPx = (startMins - TIMELINE_START_HOUR * 60) * (PX_PER_HOUR / 60);
  const heightPx = Math.max(MIN_EVENT_HEIGHT_PX, previewDuration * (PX_PER_HOUR / 60));

  // Positioned relative to the events wrapper (which starts at LEFT_GUTTER)
  const style: React.CSSProperties = {
    position: "absolute",
    top: topPx,
    height: heightPx,
    left: `${(colIdx / totalCols) * 100}%`,
    width: `calc(${100 / totalCols}% - 2px)`,
    zIndex: 10,
  };

  const endMins = startMins + previewDuration;
  const timeRange = `${formatMinutesAsTime(startMins, timeFormat)}–${formatMinutesAsTime(endMins, timeFormat)}`;

  const RESIZE_H = Math.min(12, Math.floor(heightPx / 3));

  function handleResizePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const handle = e.currentTarget;
    const pointerId = e.pointerId;
    handle.setPointerCapture(pointerId);
    isResizingRef.current = true;

    function onMove(ev: PointerEvent) {
      setResizeDeltaPx(ev.clientY - startY);
    }

    function onUp(ev: PointerEvent) {
      isResizingRef.current = false;
      cleanup();
      const delta = ev.clientY - startY;
      const newDuration = Math.min(1440 - startMins, Math.max(snapMins, Math.round((baseDuration + delta) / snapMins) * snapMins));
      setResizeDeltaPx(0);
      if (newDuration > 0) onSetDuration(assignment.id, newDuration);
    }

    function cleanup() {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onCancel);
      handle.removeEventListener("lostpointercapture", onCancel);
    }
    function onCancel() { cleanup(); isResizingRef.current = false; setResizeDeltaPx(0); }
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onCancel);
    handle.addEventListener("lostpointercapture", onCancel);
  }

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className={cn(
        "group pointer-events-auto relative flex gap-1 px-1.5 cursor-grab select-none touch-none rounded-md border overflow-hidden active:cursor-grabbing",
        heightPx > 36 ? "items-start pt-1.5" : "items-center",
        assignment.completed
          ? "border-success/20 bg-success/[0.08]"
          : "border-brand/20 bg-brand/[0.07]",
        focused && "ring-2 ring-brand/60",
        isDragging && "opacity-0",
      )}
    >
      <Checkbox
        checked={assignment.completed}
        onChange={() => onToggle(assignment.id)}
        size="xs"
        uncheckedClassName="bg-white/80"
      />

      {/* Title + time + optional location */}
      <div className="min-w-0 flex flex-1 flex-col justify-center overflow-hidden">
        <div className="flex items-center gap-1.5">
          {onOpenSchedule && !assignment.completed && !assignment.disabled && <button type="button" onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onOpenSchedule(assignment.id);}} aria-label={"Edit schedule for " + goal.title} className="flex min-w-0 flex-1 items-center gap-1 text-left text-[11px] font-semibold text-slate-800 md:hidden"><span className="min-w-0 flex-1 truncate">{goal.title}</span><Pencil className="h-3 w-3 shrink-0 text-brand" aria-hidden="true"/></button>}
          <div className={cn("min-w-0 flex-1", onOpenSchedule && !assignment.completed && !assignment.disabled && "hidden md:block")}><EditableGoalTitle
            title={goal.title}
            onRename={isPrebuiltGoal(goal.id) ? undefined : (nextTitle) => onRenameGoal(goal.id, nextTitle)}
            className={cn(
              "min-w-0 flex-1 truncate text-[10.5px] font-semibold leading-none",
              assignment.completed ? "text-slate-400 line-through decoration-slate-300" : "text-slate-800",
            )}
            inputClassName="text-[10.5px] font-semibold"
          /></div>
          <span className="shrink-0 text-[9px] tabular-nums leading-none text-slate-400">
            {timeRange}
          </span>
        </div>
        {assignment.location && heightPx > 44 && (
          <p className="mt-0.5 truncate text-[9px] leading-none text-slate-400">
            📍 {assignment.location}
          </p>
        )}
      </div>

      {/* Remove — hover only */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onUnschedule(assignment.id); }}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label="Remove scheduled time"
        className="hidden shrink-0 opacity-100 transition-opacity md:block md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
      >
        <X className="h-3 w-3 text-slate-300 hover:text-red-400" strokeWidth={2.5} />
      </button>

      {/* Resize handle — absolute, does NOT participate in flex layout */}
      <div
        onPointerDown={handleResizePointerDown}
        className="absolute bottom-0 left-0 right-0 cursor-s-resize touch-none z-20 flex items-end justify-center pb-0.5"
        style={{ height: RESIZE_H }}
      >
        <div className="w-6 h-[2px] rounded-full bg-slate-400/30 group-hover:bg-slate-400/60 transition-colors" />
      </div>
    </div>
  );
}

// ─── Left panel: DayTimeline ─────────────────────────────────────────────────
function DayTimeline({
  assignments,
  goals,
  isoDate,
  onToggle,
  onUnschedule,
  onSetDuration,
  onRenameGoal,
  zmanim,
  timeFormat,
  snapMins,
  defaultDurationMins,
  onPreferenceChange,
  activeDragWindowBands,
  timelinePreview,
  dragNotice,
  onOpenSchedule,
  onAddAtTime,
  focusAssignmentId,
  onOpenZmanim,
}: {
  assignments: DayAssignment[];
  goals: Goal[];
  isoDate: string;
  onToggle: (id: string) => void;
  onUnschedule: (id: string) => void;
  onSetDuration: (id: string, mins: number) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  zmanim?: DayZmanim;
  timeFormat: "12h" | "24h";
  snapMins: number;
  defaultDurationMins: number;
  onPreferenceChange: (key: "timelineSnapMins" | "timelineDefaultDurationMins", value: number) => void;
  activeDragWindowBands?: GoalTimeWindowBand[];
  timelinePreview?: TimelineDragPreview | null;
  dragNotice?: string;
  onOpenSchedule?: (id?: string) => void;
  onOpenZmanim?: (name?: string) => void;
  onAddAtTime?: (time: string) => void;
  focusAssignmentId?: string | null;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const isToday = isoDate === todayIso();
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Current time indicator — null until mounted to avoid SSR/client mismatch
  const [currentTime, setCurrentTime] = useState<string | null>(null);
  useEffect(() => {
    if (!isToday) return;
    setCurrentTime(nowTime());
    const id = setInterval(() => setCurrentTime(nowTime()), 60_000);
    return () => clearInterval(id);
  }, [isToday]);

  const autoScrollKey = useRef("");
  const focusedAssignment = assignments.find(a => a.id === focusAssignmentId && a.scheduledTime);
  const focusedTime = focusedAssignment?.scheduledTime;
  const firstScheduledTime = assignments.filter(a => a.scheduledTime && !a.completed && !a.disabled).map(a => a.scheduledTime!).sort()[0];
  // Scroll on date changes, first data hydration, or a specific event handoff.
  // Do not reset the user's scroll position on ordinary checklist updates.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    if (!mobile && !isToday && !focusedTime) return;
    const key = isoDate + (focusedTime ? ":" + focusAssignmentId + ":" + focusedTime : isToday ? ":today" : firstScheduledTime ? ":scheduled" : ":empty");
    if (autoScrollKey.current === key) return;
    autoScrollKey.current = key;
    const minutes = focusedTime ? parseHHMM(focusedTime) : isToday ? parseHHMM(nowTime()) : firstScheduledTime ? parseHHMM(firstScheduledTime) : 480;
    if (Number.isFinite(minutes)) el.scrollTop = Math.max(0, minutes - 60);
    if (mobile && focusedTime) el.closest("[data-day-timeline]")?.scrollIntoView({block:"nearest"});
  }, [isoDate, isToday, firstScheduledTime, focusAssignmentId, focusedTime]);

  // Current time position (null until mounted)
  const ctMinsFromStart = currentTime ? parseHHMM(currentTime) - TIMELINE_START_HOUR * 60 : -1;
  const currentTimeLabel = formatClockTime(currentTime ?? undefined, timeFormat);

  // Scheduled assignments with valid times
  const scheduledAssignments = useMemo(() =>
    assignments.filter((a) => {
      const t = a.scheduledTime;
      return t !== undefined && !isNaN(parseHHMM(t));
    }).map((a) => {
      const startMins = parseHHMM(a.scheduledTime ?? "00:00");
      const dur = a.durationMins ?? defaultDurationMins;
      return { assignment: a, startMins, endMins: startMins + dur };
    }),
    [assignments, defaultDurationMins],
  );

  // Column layout for overlapping events
  const colLayout = useMemo(() =>
    layoutEvents(scheduledAssignments.map(({ assignment, startMins, endMins }) => ({
      id: assignment.id, startMins, endMins,
    }))),
    [scheduledAssignments],
  );

  const snapOptions: { label: string; value: number }[] = [
    { label: "5m", value: 5 },
    { label: "15m", value: 15 },
    { label: "30m", value: 30 },
    { label: "60m", value: 60 },
  ];
  const durationOptions: { label: string; value: number }[] = [
    { label: "15m", value: 15 },
    { label: "30m", value: 30 },
    { label: "45m", value: 45 },
    { label: "1h", value: 60 },
    { label: "1.5h", value: 90 },
    { label: "2h", value: 120 },
  ];

  return (
    <div data-day-timeline className="relative flex scroll-mt-20 flex-col rounded-xl border border-slate-200/80 bg-white shadow-sm md:rounded-2xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-1 md:px-4 md:py-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Timeline</p>
        <div className="flex items-center gap-1.5">
        {zmanim && <button type="button" onClick={() => onOpenZmanim?.()} className="flex min-h-11 items-center gap-1 text-xs font-semibold text-brand"><Sun className="h-4 w-4"/> Zmanim</button>}
        <button
          type="button"
          aria-label="Timeline settings"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((s) => !s)}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-md transition-colors md:h-auto md:w-auto md:p-1",
            settingsOpen ? "bg-slate-100 text-slate-600" : "text-slate-300 hover:text-slate-500",
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
        </div>
      </div>

      {dragNotice && <p role="status" className="border-b border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">{dragNotice}</p>}
      {/* Inline settings panel */}
      {settingsOpen && (
        <div className="absolute right-2 top-12 z-[65] w-[min(19rem,calc(100%-1rem))] space-y-2 rounded-xl border border-line bg-white p-3 shadow-lg md:static md:w-auto md:rounded-none md:border-0 md:border-b md:bg-slate-50/50 md:px-4 md:py-3 md:shadow-none"><div className="flex items-center justify-between md:hidden"><span className="text-xs font-bold">Timeline settings</span><button type="button" aria-label="Close timeline settings" onClick={()=>setSettingsOpen(false)} className="flex h-9 w-9 items-center justify-center"><X className="h-4 w-4"/></button></div>
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2.5">
            <span className="md:w-28 shrink-0 text-[10.5px] font-semibold text-slate-500">Snap to grid</span>
            <div className="flex gap-1">
              {snapOptions.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onPreferenceChange("timelineSnapMins", value)}
                  className={cn(
                    "min-h-9 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors md:min-h-0 md:text-[10.5px]",
                    snapMins === value
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2.5">
            <span className="md:w-28 shrink-0 text-[10.5px] font-semibold text-slate-500">Default duration</span>
            <div className="flex flex-wrap gap-1">
              {durationOptions.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onPreferenceChange("timelineDefaultDurationMins", value)}
                  className={cn(
                    "min-h-9 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors md:min-h-0 md:text-[10.5px]",
                    defaultDurationMins === value
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {focusedAssignment?.location && <div className="flex items-start gap-2 border-b border-line bg-brand-soft px-3 py-2 text-xs text-slate-700 md:hidden"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand"/><div className="min-w-0"><strong>{goals.find(g=>g.id===focusedAssignment.goalId)?.title} · {formatClockTime(focusedTime,timeFormat)}</strong><p className="mt-0.5 break-words">{focusedAssignment.location}</p></div></div>}
      {/* Scroll container — always clip x, scroll y */}
      <div
        ref={scrollRef}
        className="relative h-[clamp(320px,62dvh,640px)] overflow-y-auto overflow-x-hidden md:h-[600px]"
      >
        <div className="relative" style={{ height: TOTAL_HEIGHT_PX }}>
          {scheduledAssignments.length === 0 && (
            <TaskListEmptyState
              message="Nothing is on the calendar yet."
              description="Drag a checklist item here to give it a start time."
              className="pointer-events-none absolute left-[68px] right-4 top-5 z-10 hidden md:block rounded-xl border border-dashed border-slate-200 bg-slate-50/85 px-4 py-3 shadow-sm"
            />
          )}

          {/* Left gutter: zmanim stripe + hour labels */}
          <div
            className="absolute top-0 bottom-0 pointer-events-none z-20"
            style={{ left: 0, width: LEFT_GUTTER }}
          >
            {/* Zmanim stripe segments */}
            {zmanim && (
              <div className="pointer-events-auto">
                {getZmanDisplayPeriods(zmanim).map((p,i) => (
                  <button key={i} type="button" aria-label={zmanDisplayLabel(p.name)} title={zmanDisplayLabel(p.name) + (p.boundaryTime ? " " + formatZmanTime(p.boundaryTime,zmanim.tzid,timeFormat) : "")} onClick={() => onOpenZmanim?.(p.name)} className="pointer-events-auto absolute left-0 w-11 touch-manipulation md:w-2" style={{top:p.startHour * PX_PER_HOUR,height:(p.endHour-p.startHour)*PX_PER_HOUR}}>
                    <span className="absolute inset-y-0 left-0 w-2 rounded-sm md:w-1" style={{backgroundColor:p.color}} />
                  </button>
                ))}
              </div>
            )}
            {/* Hour labels */}
            {HOURS.map((hour) => (
              <div
                key={hour}
                className={cn("absolute flex h-3 items-center justify-end pr-1.5", hour !== TIMELINE_START_HOUR && "-translate-y-1/2")}
                style={{ top: (hour - TIMELINE_START_HOUR) * PX_PER_HOUR, left: 4, width: LEFT_GUTTER - 4 }}
              >
                <span className="block whitespace-nowrap text-[10.5px] leading-3 font-medium tabular-nums text-slate-600">{formatHourLabel(hour, timeFormat)}</span>
              </div>
            ))}
          </div>

          {/* Hour separator lines */}
          {HOURS.map((hour) => (
            <div
              key={hour}
              className="absolute border-t border-slate-300/80 pointer-events-none"
              style={{ left: LEFT_GUTTER, right: 0, top: (hour - TIMELINE_START_HOUR) * PX_PER_HOUR }}
            />
          ))}

          {/* Minor grid lines */}
          <MinorGridLines snapMins={snapMins} />

          {/* Drop slots */}
          {Array.from({ length: Math.floor((TIMELINE_TOTAL_HOURS * 60) / snapMins) }, (_, i) => (
            <DropSlot key={i} minutesFromStart={i * snapMins} snapMins={snapMins} onAddAtTime={onAddAtTime} />
          ))}

          {/* Time window bands — shown while dragging to indicate valid placement zones */}
          {activeDragWindowBands?.flatMap((band, bi) => {
            if (band.startHour === null) return [];
            const wraps = band.endHour !== null && band.endHour < band.startHour;
            // For overnight windows (e.g. Maariv 8pm–4am) only show the evening segment.
            // The early-morning carryover (12am–4am) belongs conceptually to the previous
            // night and showing it alongside the evening band looks like two separate prayers.
            const segments = wraps
              ? [{ start: band.startHour, end: TIMELINE_START_HOUR + TIMELINE_TOTAL_HOURS }]
              : [{ start: band.startHour, end: band.endHour ?? (TIMELINE_START_HOUR + TIMELINE_TOTAL_HOURS) }];
            return segments.map((seg, si) => (
              <div
                key={`band-${bi}-${si}`}
                className={cn(
                  "absolute pointer-events-none z-[1]",
                  band.kind === "ideal"
                    ? "bg-emerald-400/10 border-l-[3px] border-emerald-400/40"
                    : "bg-amber-400/10 border-l-[3px] border-amber-400/40",
                )}
                style={{
                  left: LEFT_GUTTER,
                  right: 0,
                  top: (seg.start - TIMELINE_START_HOUR) * PX_PER_HOUR,
                  height: Math.max(0, (seg.end - seg.start) * PX_PER_HOUR),
                }}
              />
            ));
          })}

          {/* Event blocks — inside a gutter-offset container so % widths don't include the gutter */}
          <div className="pointer-events-none absolute top-0 bottom-0" style={{ left: LEFT_GUTTER, right: 0 }}>
            {scheduledAssignments.map(({ assignment }) => {
              const goal = goals.find((g) => g.id === assignment.goalId);
              if (!goal) return null;
              const layout = colLayout.get(assignment.id) ?? { colIdx: 0, totalCols: 1 };
              return (
                <EventBlock
                  key={assignment.id}
                  assignment={assignment}
                  goal={goal}
                  colIdx={layout.colIdx}
                  totalCols={layout.totalCols}
                  defaultDurationMins={defaultDurationMins}
                  snapMins={snapMins}
                  timeFormat={timeFormat}
                  onToggle={onToggle}
                  onUnschedule={onUnschedule}
                  onSetDuration={onSetDuration}
                  onRenameGoal={onRenameGoal}
                  onOpenSchedule={onOpenSchedule}
                  focused={assignment.id === focusAssignmentId}
                />
              );
            })}
          </div>

          {/* One snapped event preview, replacing the moving source and pointer pill. */}
          {timelinePreview && (
            <div className={cn("pointer-events-none absolute z-[55] flex items-center gap-1.5 overflow-hidden rounded-md border-2 px-2 shadow-md",
              timelinePreview.blocked ? "border-red-400 bg-red-50 text-red-800" : "border-brand bg-blue-100 text-slate-900")}
              style={{left: LEFT_GUTTER, right: 2, top: timelinePreview.start * PX_PER_HOUR / 60, height: Math.max(MIN_EVENT_HEIGHT_PX, timelinePreview.duration * PX_PER_HOUR / 60)}}>
              <span className="min-w-0 flex-1 truncate text-[11px] font-bold">{timelinePreview.title}</span>
              <span className="shrink-0 text-[10px] font-semibold tabular-nums">{formatMinutesAsTime(timelinePreview.start,timeFormat)}–{formatMinutesAsTime(timelinePreview.start+timelinePreview.duration,timeFormat)}</span>
              {timelinePreview.blocked && <X className="h-3 w-3 shrink-0" aria-hidden="true"/>}
            </div>
          )}

          {/* Current time indicator */}
          {isToday && ctMinsFromStart >= 0 && ctMinsFromStart <= TOTAL_HEIGHT_PX && (
            <div
              className="absolute pointer-events-none z-20 flex items-center gap-1"
              style={{ top: ctMinsFromStart, left: LEFT_GUTTER, right: 0 }}
            >
              <span className="rounded-full bg-brand px-1.5 py-[1px] text-[9px] font-bold tabular-nums text-white">
                {currentTimeLabel}
              </span>
              <div className="h-[2px] flex-1 rounded-full bg-brand/40" />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}


function ChecklistSectionHeader({
  label,
  count,
  tone = "muted",
  expanded = true,
  onToggle,
}: {
  label: string;
  count: number;
  tone?: "muted" | "missed" | "completed";
  expanded?: boolean;
  onToggle?: () => void;
}) {
  const colorClass =
    tone === "missed"
      ? "text-red-400 hover:bg-red-50 hover:text-red-500"
      : tone === "completed"
        ? "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
        : "text-slate-400";
  const countClass =
    tone === "missed"
      ? "bg-red-50 text-red-500"
      : tone === "completed"
        ? "bg-emerald-50 text-emerald-600"
        : "bg-slate-100 text-slate-500";

  const content = (
    <>
      <span>{onToggle ? `${expanded ? "Hide" : "Show"} ${label.toLowerCase()}` : label}</span>
      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums", countClass)}>
        {count}
      </span>
    </>
  );

  if (!onToggle) {
    return (
      <div className={cn("flex w-full items-center justify-between px-2 py-1.5 text-[11px] font-semibold", colorClass)}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn("flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-[11px] font-semibold transition", colorClass)}
    >
      {content}
    </button>
  );
}

// ─── Right panel: DayChecklist ────────────────────────────────────────────────
function DayChecklist({
  date,
  relativeLabel,
  metadata,
  occurrences,
  isoDate,
  isToday,
  timeFormat,
  onToggleDate,
  onToggleAssignment,
  onRemoveAssignment,
  onAddTask,
  onNavigateToDate,
  onRenameGoal,
  onReorderGoals,
  zmanim,
  backlogEntriesByGoal,
  missedBehavior,
}: {
  date: Date;
  relativeLabel: string;
  metadata?: CalendarDayMetadata;
  occurrences: GoalOccurrence[];
  isoDate: string;
  isToday: boolean;
  timeFormat: "12h" | "24h";
  onToggleDate: (goalId: string, isoDate: string, source?: "checklist") => void;
  onToggleAssignment: (id: string) => void;
  onRemoveAssignment: (id: string) => void;
  onAddTask: (title: string, isoDate: string) => void;
  onNavigateToDate: (date: Date) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  onReorderGoals?: (prev: string[], next: string[]) => void;
  zmanim?: DayZmanim;
  backlogEntriesByGoal: Map<string, DailyBacklogEntry[]>;
  missedBehavior?: "punish" | "forgive";
}) {
  const [now, setNow] = useState(() => new Date());
  const [showCompleted, setShowCompleted] = useState(true);
  const [showMissed, setShowMissed] = useState(true);
  const { setNodeRef: setDropRef, isOver: isOverChecklist } = useDroppable({ id: isoDate });

  useEffect(() => {
    if (!isToday) return;
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, [isToday]);

  const itemIds = [...new Set(occurrences.map((occurrence) => occurrence.goal.id))];

  const totalCount = occurrences.length;
  const completedCount = occurrences.filter((occurrence) => occurrence.completed).length;
  const allDone = totalCount > 0 && completedCount === totalCount;
  const isPastDate = isoDate < todayIso();
  const isMissedOccurrence = (item: GoalOccurrence) => {
    if (item.completed) return false;
    if (isPastDate) return true;
    if (!isToday) return false;
    return getGoalTimeStateForNow(item.goal, zmanim, true, now) === "expired";
  };
  const activeOccurrences = occurrences.filter((item) => !item.completed && !isMissedOccurrence(item));
  const missedOccurrences = occurrences.filter(isMissedOccurrence);
  const completedOccurrences = occurrences.filter((item) => item.completed);

  const tomorrow = addDays(date, 1);

  const timePills = buildCalendarMetaPills(metadata);
  const renderOccurrence = (item: GoalOccurrence) => (
    <OccurrenceItem
      key={item.id}
      item={item}
      density="comfortable"
      isToday={isToday}
      now={now}
      zmanim={zmanim}
      timeFormat={timeFormat}
      onToggle={
        item.source === "auto"
          ? () => onToggleDate(item.goal.id, item.occurrenceDate, "checklist")
          : () => onToggleAssignment(item.actionId)
      }
      onRemove={item.source === "assignment" ? () => onRemoveAssignment(item.actionId) : undefined}
      onRenameGoal={onRenameGoal}
      backlogEntries={backlogEntriesByGoal.get(item.goal.id) ?? []}
      onResolveBacklogDate={(goalId, date) => onToggleDate(goalId, date)}
      enableDrag
      allIds={itemIds}
      onReorderGoals={onReorderGoals ?? (() => {})}
      missedBehavior={missedBehavior}
    />
  );

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      {/* Day header */}
      <div className="border-b border-slate-100 px-3 py-2 md:px-5 md:py-4">
        <div className="flex flex-wrap items-start justify-between gap-3 md:flex-nowrap">
          <div>
            <p className="hidden text-[11px] font-bold uppercase tracking-[0.18em] text-brand md:block">
              {relativeLabel}
            </p>
            <h2 className="mt-0.5 text-base font-bold leading-tight tracking-tight text-slate-900 md:text-[1.75rem] md:font-black md:leading-none">
              <span className="md:hidden">Checklist <span className="ml-1 text-xs font-medium text-slate-500">· {relativeLabel}</span></span><span className="hidden md:inline">{date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</span>
            </h2>
            {metadata?.hebrewDateLabel && (
              <p className="mt-1 text-[12px] font-medium text-slate-500">{metadata.hebrewDateLabel}</p>
            )}
            {(metadata?.holidays?.[0] || metadata?.parsha) && (
              <p className="mt-0.5 text-[12px] font-semibold text-slate-700">
                {metadata?.holidays?.[0] ?? metadata?.parsha}
              </p>
            )}
          </div>
          <CalendarMetaPills pills={timePills} density="comfortable" orientation="vertical" align="end" className="pt-1" />
        </div>
      </div>

      {/* All-done banner */}
      {allDone && (
        <CompletionBanner message="All done for today - great work!" className="mx-4 mt-4" />
      )}

      {/* Task list — also a drop target for goal pills from the tray */}
      <div
        ref={setDropRef}
        className={cn(
          "flex flex-1 flex-col gap-px px-2 py-1 transition-colors md:px-3 md:py-3",
          isOverChecklist && "bg-brand/[0.025]",
        )}
      >
        {activeOccurrences.length > 0 ? (
          <div className="space-y-px">
            {activeOccurrences.map(renderOccurrence)}
          </div>
        ) : null}

        {missedOccurrences.length > 0 ? (
          <div className={cn("mt-2", activeOccurrences.length > 0 && "border-t border-red-100 pt-2")}>
            <ChecklistSectionHeader
              label="Missed"
              count={missedOccurrences.length}
              tone="missed"
              expanded={showMissed}
              onToggle={() => setShowMissed((value) => !value)}
            />
            {showMissed ? (
              <div className="mt-1 space-y-px rounded-2xl border border-red-100 bg-red-50/30 p-1">
                {missedOccurrences.map(renderOccurrence)}
              </div>
            ) : null}
          </div>
        ) : null}

        {completedOccurrences.length > 0 ? (
          <div className={cn("mt-2", (activeOccurrences.length > 0 || missedOccurrences.length > 0) && "border-t border-emerald-100 pt-2")}>
            <ChecklistSectionHeader
              label="Completed"
              count={completedOccurrences.length}
              tone="completed"
              expanded={showCompleted}
              onToggle={() => setShowCompleted((value) => !value)}
            />
            {showCompleted ? (
              <div className="mt-1 space-y-px rounded-2xl bg-emerald-50/45 p-1">
                {completedOccurrences.map(renderOccurrence)}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Empty state */}
        {totalCount === 0 && (
          <TaskListEmptyState
            message="No tasks are in the checklist yet."
            description="Drag a goal onto the timeline or add a one-off task below."
            className="px-2 py-2"
          />
        )}

        <InlineAddTask
          onAddTask={(title) => onAddTask(title, isoDate)}
          density="comfortable"
          addLabel="+ Add one-off task"
          placeholder="Quick task for today…"
        />
      </div>

      {/* Footer */}
      <div className="border-t border-slate-100 px-3 py-1 md:px-5 md:py-3">
        <div className="flex items-center justify-between gap-3">
          <CompletionCount completedCount={completedCount} totalCount={totalCount} />

          <button
            type="button"
            onClick={() => onNavigateToDate(tomorrow)}
            className={cn(
              "rounded-xl px-4 py-2 text-[12.5px] font-semibold transition-all",
              allDone
                ? "animate-pulse bg-success text-white shadow-sm hover:bg-success/90 [animation-iteration-count:3]"
                : "text-slate-400 hover:text-brand",
            )}
          >
            Plan Tomorrow →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
function DailyEncouragementCard({ date }: { date: Date }) {
  const [quote, setQuote] = useState<ReturnType<typeof getDailyEncouragement> | null>(null);
  useEffect(() => { setQuote(getDailyEncouragement(date)); }, [date]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand/10 bg-gradient-to-br from-brand/[0.04] via-white to-white shadow-sm">
      <div className="h-[3px] bg-gradient-to-r from-brand via-brand/60 to-transparent" />
      <span
        aria-hidden
        className="pointer-events-none absolute -top-2 left-3 select-none font-serif text-[6rem] leading-none text-brand/[0.07]"
      >
        &ldquo;
      </span>
      <div className="relative flex flex-col gap-1.5 px-3 py-3 md:gap-2.5 md:px-4 md:py-4">
        <p className="text-xs font-semibold text-brand md:text-[9.5px] md:font-black md:uppercase md:tracking-[0.18em]">
          Encouragement of the Day
        </p>
        <blockquote className="text-sm font-medium leading-snug text-slate-800 md:text-[12.5px] md:leading-[1.65]">
          {quote?.text ?? " "}
        </blockquote>
        {quote && (
          <div className="border-t border-slate-100 pt-2">
            <p className="text-[11px] font-bold text-slate-600">{quote.attribution}</p>
            {quote.source && (
              <p className="mt-0.5 text-[10px] text-slate-400">{quote.source}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function DayFocus({
  date,
  relativeLabel,
  goals,
  dayAssignments,
  metadata,
  onToggleDate,
  onToggleAssignment,
  onRemoveAssignment,
  onUnscheduleAssignment,
  onAddTask,
  onNavigateToDate,
  onRenameGoal,
  zmanim,
  timeFormat = "24h",
  timelineSnapMins,
  timelineDefaultDurationMins,
  onTimelinePreferenceChange,
  onSetDuration,
  goalOrder = [],
  onReorderGoals,
  missedBehavior,
  activeDragWindowBands,
  timelinePreview,
  dragNotice,
  onOpenSchedule,
  onAddAtTime,
  focusAssignmentId,
}: DayFocusProps) {
  const isoDate = toIsoDate(date);
  const [checklistExpanded, setChecklistExpanded] = useState(false);
  useEffect(() => { try { setChecklistExpanded(localStorage.getItem("beseder-mobile-checklist-expanded") === "true"); } catch {} }, []);
  function toggleChecklist() { const next = !checklistExpanded; setChecklistExpanded(next); try { localStorage.setItem("beseder-mobile-checklist-expanded", String(next)); } catch {} }
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [inspirationExpanded, setInspirationExpanded] = useState(false);
  const [zmanimOpen, setZmanimOpen] = useState(false);
  const [selectedZman, setSelectedZman] = useState<string>();
  const zmanDialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = zmanDialogRef.current; if (!zmanimOpen || !dialog) return; if (!dialog.open) dialog.showModal(); return () => {if (dialog.open) dialog.close();}; }, [zmanimOpen]);
  const openZmanim = (name?: string) => {setSelectedZman(name);setZmanimOpen(true);};
  const isToday = isoDate === todayIso();
  const backlogToday = todayIso();
  const backlogEntriesByGoal = useMemo(
    () => new Map(goals.map((goal) => [goal.id, getDailyBacklogEntries(goal, new Date())])),
    [goals, backlogToday],
  );

  const assignedItems = dayAssignments
    .filter((a) => a.date === isoDate && !a.skipped)
    .map((a) => ({ assignment: a, goal: goals.find((g) => g.id === a.goalId) }))
    .filter((item): item is { assignment: DayAssignment; goal: Goal } => item.goal !== undefined);
  const occurrences = sortGoalOccurrences(
    buildGoalOccurrencesForDate({
      date,
      goals,
      dayAssignments,
    }),
    goalOrder,
  );

  return (
    <div className="grid grid-cols-1 gap-2 md:gap-4 xl:grid-cols-[minmax(0,27fr)_minmax(0,51fr)_minmax(0,22fr)]">
      {zmanimOpen && zmanim && <dialog ref={zmanDialogRef} aria-labelledby="zmanim-title" onCancel={e=>{e.preventDefault();setZmanimOpen(false);}} onClick={e=>{if(e.target===e.currentTarget)setZmanimOpen(false);}} className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-2xl border-0 bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/35 md:inset-0 md:m-auto md:max-w-md md:rounded-2xl"><div className="flex max-h-[82dvh] flex-col"><div className="border-b border-line px-4 py-3"><div className="flex items-center justify-between"><h2 id="zmanim-title" className="text-lg font-bold">Zmanim</h2><button type="button" onClick={()=>setZmanimOpen(false)} aria-label="Close zmanim" className="flex h-11 w-11 items-center justify-center"><X className="h-5 w-5"/></button></div><p className="text-xs text-text-muted">{date.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})} · {zmanim.tzid.replaceAll("_"," ")}</p>{selectedZman && <p className="mt-1 text-sm font-semibold text-brand">{zmanDisplayLabel(selectedZman)}</p>}</div><div className="min-h-0 overflow-y-auto overscroll-contain px-4"><p className="py-2 text-xs text-text-muted">The timeline stripe and current morning deadline rules use GRA. MGA below uses fixed 72-minute dawn/nightfall; other calculations exist.</p>{getZmanDisplayTimes(zmanim).map((item,i)=><div key={i} className={cn("flex min-h-11 items-center gap-2 border-t border-line/50 py-2",selectedZman && item.label===zmanDisplayLabel(selectedZman) && "bg-brand-soft")}><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{backgroundColor:item.color}}/><span className="min-w-0 flex-1 text-sm font-medium">{item.label}</span><span className="shrink-0 text-sm font-semibold tabular-nums">{formatZmanTime(item.time,zmanim.tzid,timeFormat)}</span></div>)}</div><p className="border-t border-line px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-text-muted">Calculated times; follow your local luach and minhag. The stripe marks the interval after each displayed boundary, not a ruling on twilight.</p></div></dialog>}
      <div className="order-first min-w-0 md:hidden">
        <button type="button" onClick={toggleChecklist} aria-expanded={checklistExpanded} aria-controls="mobile-daily-checklist" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left">
          <span className="flex min-h-7 items-center gap-2 text-sm font-semibold text-slate-800"><ListChecks className="h-4 w-4 text-brand" aria-hidden="true"/> Daily checklist <span className="ml-auto text-xs tabular-nums text-slate-500">{occurrences.filter(o=>o.completed).length}/{occurrences.length} done</span><ChevronDown className={cn("h-4 w-4 text-slate-500",checklistExpanded&&"rotate-180")}/></span>
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-brand" style={{width: (occurrences.length ? 100 * occurrences.filter(o=>o.completed).length / occurrences.length : 0) + "%"}}/></span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-slate-500"><span>{occurrences.filter(o=>!o.completed && !o.assignment?.scheduledTime).length} unscheduled remaining</span><span>{metadata?.hebrewDateLabel}</span></span>
        </button>
      </div>
      <div className="order-2 min-w-0 xl:order-none">
        <DayTimeline
          assignments={assignedItems.map((i) => i.assignment)}
          goals={goals}
          isoDate={isoDate}
          onToggle={onToggleAssignment}
          onUnschedule={onUnscheduleAssignment}
          onSetDuration={onSetDuration}
          onRenameGoal={onRenameGoal}
          zmanim={zmanim}
          timeFormat={timeFormat}
          snapMins={timelineSnapMins}
          defaultDurationMins={timelineDefaultDurationMins}
          onPreferenceChange={onTimelinePreferenceChange}
          activeDragWindowBands={activeDragWindowBands}
          timelinePreview={timelinePreview}
          dragNotice={dragNotice}
          onOpenSchedule={onOpenSchedule}
          onAddAtTime={onAddAtTime}
          focusAssignmentId={focusAssignmentId}
          onOpenZmanim={openZmanim}
        />
      </div>
      <div id="mobile-daily-checklist" className={cn("order-1 min-w-0 md:block xl:order-none", !checklistExpanded && "hidden")}>
        <DayChecklist
          date={date}
          relativeLabel={relativeLabel}
          metadata={metadata}
          occurrences={occurrences}
          isoDate={isoDate}
          isToday={isToday}
          timeFormat={timeFormat}
          onToggleDate={onToggleDate}
          onToggleAssignment={onToggleAssignment}
          onRemoveAssignment={onRemoveAssignment}
          onAddTask={onAddTask}
          onNavigateToDate={onNavigateToDate}
          onRenameGoal={onRenameGoal}
          onReorderGoals={onReorderGoals}
          zmanim={zmanim}
          backlogEntriesByGoal={backlogEntriesByGoal}
          missedBehavior={missedBehavior}
        />
      </div>
      <div className="order-3 flex min-w-0 flex-col gap-2 md:gap-4 xl:order-none">
        <button type="button" onClick={()=>setNotesExpanded(v=>!v)} aria-expanded={notesExpanded} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 md:hidden"><span className="flex items-center gap-2"><NotebookPen className="h-4 w-4 text-brand"/>Notes</span><ChevronDown className={cn("h-4 w-4",notesExpanded&&"rotate-180")}/></button>
        <div className={cn("min-w-0 md:order-2 md:block",!notesExpanded&&"hidden")}><DayScratchpad isoDate={isoDate} className="flex-1"/></div>
        <button type="button" onClick={()=>setInspirationExpanded(v=>!v)} aria-expanded={inspirationExpanded} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 md:hidden"><span className="flex items-center gap-2"><Quote className="h-4 w-4 text-brand"/>Daily inspiration</span><ChevronDown className={cn("h-4 w-4",inspirationExpanded&&"rotate-180")}/></button>
        <div className={cn("md:order-1 md:block",!inspirationExpanded&&"hidden")}><DailyEncouragementCard date={date}/></div>
      </div>
    </div>
  );
}
