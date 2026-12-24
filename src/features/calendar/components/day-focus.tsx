"use client";

import { loggedBlock } from "../lib/completion-log";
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
import { layoutEvents } from "@/features/calendar/lib/timeline-layout";

import { eventsOn, type GoogleEvent } from "@/features/google-calendar/lib/events";
import { GoogleEventBox } from "@/features/google-calendar/components/google-event";
import type {DevicePreferences} from "@/features/settings/lib/device-preferences";

interface DayFocusProps {
  googleEvents?: GoogleEvent[];
  devicePrefs?:DevicePreferences;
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
    disabled: !!assignment.loggedDate,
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

      {!assignment.loggedDate && <>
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
      </>}
    </div>
  );
}

// ─── Left panel: DayTimeline ─────────────────────────────────────────────────
function DayTimeline({
  timelineStart="now",showZmanimStripe=true,googleEvents,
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
  timelineStart?:DevicePreferences["timelineStart"];
  showZmanimStripe?:boolean;
  googleEvents: GoogleEvent[];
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
  function jumpToMinute(minutes: number) {
    const el = scrollRef.current;
    if (!el || !Number.isFinite(minutes)) return;
    const top = Math.max(0, minutes - 30);
    if (window.matchMedia("(max-width: 767px)").matches) {
      const header = document.querySelector('nav[aria-label="Main navigation"]')?.getBoundingClientRect().height ?? 56;
      window.scrollBy({ top: el.getBoundingClientRect().top + top - header - 12 });
    } else {
      el.scrollTop = top;
    }
  }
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
    if (!mobile && !isToday && !focusedTime && timelineStart==="now") return;
    const key = isoDate + ":"+timelineStart + (focusedTime ? ":" + focusAssignmentId + ":" + focusedTime : isToday ? ":today" : firstScheduledTime ? ":scheduled" : ":empty");
    if (autoScrollKey.current === key) return;
    const minutes = focusedTime ? parseHHMM(focusedTime) : timelineStart==="morning"?480:timelineStart==="first-task"?(firstScheduledTime?parseHHMM(firstScheduledTime):480):isToday?parseHHMM(nowTime()):firstScheduledTime?parseHHMM(firstScheduledTime):480;
    let frame=0;
    const apply=()=>{if(!el.clientHeight)return;if(!mobile || focusedTime) jumpToMinute(minutes);autoScrollKey.current=key;};
    if(Number.isFinite(minutes)){frame=requestAnimationFrame(()=>{apply();frame=requestAnimationFrame(apply);});}
    return()=>cancelAnimationFrame(frame);
  }, [isoDate, isToday, firstScheduledTime, focusAssignmentId, focusedTime,timelineStart]);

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

  const google = useMemo(() => eventsOn(googleEvents, isoDate), [googleEvents, isoDate]);
  // Column layout for overlapping events
  const colLayout = useMemo(() =>
    layoutEvents([...scheduledAssignments.map(({ assignment, startMins, endMins }) => ({
      id: assignment.id, startMins, endMins,
    })), ...google.timed.map(e => ({ id: e.id, startMins: e.startMins, endMins: Math.max(e.endMins, e.startMins + MIN_EVENT_HEIGHT_PX) }))]),
    [scheduledAssignments, google],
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
      <div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-slate-100 px-3 py-1 md:px-4 md:py-3">
        <p className="text-sm font-semibold text-slate-700">Schedule</p>
        <div className="flex items-center gap-1.5">
        {isToday&&<button type="button" onClick={()=>jumpToMinute(parseHHMM(nowTime()))} className="min-h-11 min-w-11 px-2 text-sm font-semibold text-brand">Now</button>}
        {(!isToday || timelineStart!=="now")&&<button type="button" onClick={()=>jumpToMinute(timelineStart==="morning"?480: firstScheduledTime?parseHHMM(firstScheduledTime):480)} className="min-h-11 min-w-11 px-2 text-xs font-semibold text-brand md:hidden">{timelineStart==="morning"?"8 AM":firstScheduledTime?"First task":"8 AM"}</button>}
        {zmanim && <button type="button" onClick={() => onOpenZmanim?.()} className="flex min-h-11 items-center gap-1 text-xs font-semibold text-brand"><Sun className="h-4 w-4"/> Zmanim</button>}
        <button
          type="button"
          aria-label="Timeline settings"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((s) => !s)}
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-md transition-colors md:h-auto md:w-auto md:p-1",
            settingsOpen ? "bg-slate-100 text-slate-600" : "text-slate-500 hover:text-slate-700",
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
        </div>
      </div>

      {dragNotice && <p role="status" className="border-b border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-800">{dragNotice}</p>}
      {/* Inline settings panel */}
      {settingsOpen && (
        <div className="min-w-0 space-y-2 border-b border-line bg-slate-50/50 px-3 py-2 md:px-4 md:py-3"><div className="flex items-center justify-between md:hidden"><span className="text-xs font-bold">Timeline settings</span><button type="button" aria-label="Close timeline settings" onClick={()=>setSettingsOpen(false)} className="flex h-11 w-11 items-center justify-center"><X className="h-4 w-4"/></button></div>
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2.5">
            <span className="md:w-28 shrink-0 text-[10.5px] font-semibold text-slate-500">Snap to grid</span>
            <div className="flex flex-wrap gap-1">
              {snapOptions.map(({ label, value }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => onPreferenceChange("timelineSnapMins", value)}
                  className={cn(
                    "min-h-11 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors md:min-h-0 md:text-[10.5px]",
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
                    "min-h-11 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors md:min-h-0 md:text-[10.5px]",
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
      {google.allDay.length > 0 && (
        <ul aria-label="All day" className="flex flex-col gap-1 border-b border-line px-3 py-2">
          {google.allDay.map(e => <li key={e.id}><GoogleEventBox event={e} className="min-h-8 items-center px-2 py-1" /></li>)}
        </ul>
      )}
      {/* Phone: page scroll. Desktop: dedicated timeline scroll. */}
      <div
        ref={scrollRef}
        className="relative min-w-0 md:h-[600px] md:overflow-y-auto md:overflow-x-hidden"
      >
        <div className="relative" style={{ height: TOTAL_HEIGHT_PX }}>
          {scheduledAssignments.length + google.timed.length === 0 && (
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
            {showZmanimStripe&&zmanim && (
              <div className="pointer-events-auto">
                {getZmanDisplayPeriods(zmanim).map((p,i) => (
                  <button key={i} type="button" aria-label={zmanDisplayLabel(p.name)} title={zmanDisplayLabel(p.name) + (p.boundaryTime ? " " + formatZmanTime(p.boundaryTime,zmanim.tzid,timeFormat) : "")} onClick={() => onOpenZmanim?.(p.name)} className="pointer-events-auto absolute left-0 w-11 touch-manipulation md:w-2" style={{top:p.startHour * PX_PER_HOUR,height:(p.endHour-p.startHour)*PX_PER_HOUR}}>
                    <span className="calendar-zman-color absolute inset-y-0 left-0 w-2 rounded-sm md:w-1" data-zman-color={p.color} style={{backgroundColor:p.color}} />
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
            {google.timed.map(e => {
              const { colIdx, totalCols } = colLayout.get(e.id) ?? { colIdx: 0, totalCols: 1 };
              const height = Math.max(MIN_EVENT_HEIGHT_PX, (e.endMins - e.startMins) * (PX_PER_HOUR / 60));
              return (
                <GoogleEventBox key={e.id} event={e} className={cn("pointer-events-auto absolute px-1.5", height > 36 ? "items-start py-1.5" : "items-center")}
                  style={{ top: e.startMins * (PX_PER_HOUR / 60), height, left: `${(colIdx / totalCols) * 100}%`, width: `calc(${100 / totalCols}% - 2px)`, zIndex: 9 }}>
                  <span className="shrink-0 text-[10px] tabular-nums text-text-muted">{formatMinutesAsTime(e.startMins, timeFormat)}</span>
                </GoogleEventBox>
              );
            })}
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
              timelinePreview.blocked ? "border-red-400 bg-red-50 text-red-800" : "border-brand bg-brand-soft text-text")}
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
      ? "text-destructive-strong hover:bg-destructive-soft"
      : tone === "completed"
        ? "text-success hover:bg-success-soft"
        : "text-text-subtle";
  const countClass =
    tone === "missed"
      ? "bg-destructive-soft text-destructive-strong"
      : tone === "completed"
        ? "bg-success-soft text-success"
        : "bg-surface-muted text-text-muted";

  const content = (
    <>
      <span className="checklist-section-name">
        {onToggle && <ChevronDown aria-hidden="true" className={cn("hidden h-4 w-4", expanded && "rotate-180")} />}
        <span className="checklist-section-action">{onToggle ? `${expanded ? "Hide" : "Show"} ${label.toLowerCase()}` : label}</span>
        <span className="checklist-section-title hidden">{label}</span>
      </span>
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
      aria-expanded={expanded}
      className={cn("checklist-section flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-[11px] font-semibold transition", colorClass)}
    >
      {content}
    </button>
  );
}

// ─── Right panel: DayChecklist ────────────────────────────────────────────────
function DayChecklist({
  completedInitiallyOpen=true,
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
  completedInitiallyOpen?:boolean;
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
  const [showCompleted, setShowCompleted] = useState(completedInitiallyOpen);
  useEffect(()=>setShowCompleted(completedInitiallyOpen),[completedInitiallyOpen]);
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
    <div className="day-checklist flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm">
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
              <p className={cn("mt-0.5 break-words text-[12px] font-semibold",metadata?.holidays?.length?"calendar-festival-label":"text-text") }>
                {[...new Set([...(metadata?.holidays??[]),metadata?.parsha].filter(Boolean))].join(" · ")}
              </p>
            )}
          </div>
          <CalendarMetaPills pills={timePills} density="comfortable" orientation="vertical" align="end" className="pt-1" />
        </div>
      </div>

      <ThemedDailyProgress completed={completedCount} total={totalCount} />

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
          <div className={cn("mt-2", activeOccurrences.length > 0 && "border-t border-line pt-2")}>
            <ChecklistSectionHeader
              label="Missed"
              count={missedOccurrences.length}
              tone="missed"
              expanded={showMissed}
              onToggle={() => setShowMissed((value) => !value)}
            />
            {showMissed ? (
              <div className="mt-1 space-y-1">
                {missedOccurrences.map(renderOccurrence)}
              </div>
            ) : null}
          </div>
        ) : null}

        {completedOccurrences.length > 0 ? (
          <div className={cn("mt-2", (activeOccurrences.length > 0 || missedOccurrences.length > 0) && "border-t border-line pt-2")}>
            <ChecklistSectionHeader
              label="Completed"
              count={completedOccurrences.length}
              tone="completed"
              expanded={showCompleted}
              onToggle={() => setShowCompleted((value) => !value)}
            />
            {showCompleted ? (
              <div className="mt-1 space-y-1">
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

// Theme-only supplements use the same occurrence counts as the daily checklist.
function ThemedDailyProgress({ completed, total }: { completed: number; total: number }) {
  const rate = total > 0 ? Math.max(0, Math.min(1, completed / total)) : 0;
  const illuminated = Math.floor(rate * 12);
  const percent = rate === 1 ? 100 : Math.min(99, Math.round(rate * 100));
  return (
    <div className="beseder-choshen-daily mx-3 mt-3 items-center gap-3 rounded-xl border border-line p-3 md:mx-5">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-text">Daily completion</p>
        <p className="my-1 text-xl font-semibold tabular-nums text-text">{percent}%</p>
        <div role="progressbar" aria-label="Daily completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="beseder-goal-progress-track h-2 w-full overflow-hidden rounded-full">
          <div className="beseder-goal-progress-fill h-full rounded-full transition-[width] duration-300" style={{ width: `${rate * 100}%` }} />
        </div>
        <p className="mt-1 text-xs text-text-muted">{completed}/{total} goals and tasks complete</p>
      </div>
      <div className="beseder-kiddush-cup" aria-hidden="true">
        <div className="beseder-kiddush-cup-bowl">
          <div className="beseder-kiddush-cup-liquid" data-empty={rate === 0 ? "true" : "false"} style={{ height: `${rate * 100}%` }} />
          <span className="beseder-kiddush-cup-reflection" />
        </div>
        <span className="beseder-kiddush-cup-rim" />
        <span className="beseder-kiddush-cup-engraving" />
        <span className="beseder-kiddush-cup-foot" />
      </div>
      <svg className="beseder-shabbos-flame" viewBox="0 0 64 84" aria-hidden="true">
        <circle className="beseder-shabbos-flame-light" cx="32" cy="22" r="20" fill="#F6C66D" style={{ opacity: rate * .22 }} />
        <rect x="22" y="40" width="20" height="30" rx="4" fill="#E9D5AD" stroke="#B8A27E" />
        <path d="M26 43v22" stroke="#FFF3D6" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 40v-5" stroke="#77513A" strokeWidth="2" />
        <g className="beseder-shabbos-flame-light" style={{ opacity: rate > 0 ? .5 + rate * .5 : 0, transform: `scale(${.65 + rate * .35})` }}>
          <path d="M32 5Q49 25 38 34Q25 42 22 28Q21 20 32 5Z" fill="#EBA64D" />
          <path d="M32 18Q41 28 35 33Q28 37 28 28Z" fill="#FFF2C8" />
        </g>
        <ellipse cx="32" cy="74" rx="17" ry="5" fill="#AAB6C6" stroke="#8190A3" />
      </svg>
      <svg className="beseder-challah-progress" viewBox="0 0 88 64" aria-hidden="true">
        <ellipse cx="44" cy="52" rx="40" ry="6" fill="#A67448" opacity=".35" />
        {Array.from({ length: 5 }, (_, i) => (
          <ellipse key={i} className="beseder-challah-segment" cx={15 + i * 14} cy={32} rx="12" ry="19" transform={`rotate(26 ${15 + i * 14} 32)`} fill={i < Math.floor(rate * 5) ? "#DCA15D" : "#B4A18A"} stroke="#A97749" strokeWidth="1" />
        ))}
      </svg>
      <svg className="beseder-chanukah-progress" viewBox="0 0 120 100" aria-hidden="true">
        <path d="M60 23V83M42 91H78M60 83L42 91M60 83L78 91" fill="none" stroke="#B68A44" strokeWidth="4" strokeLinecap="round" />
        {[12,24,36,48,72,84,96,108].map((x, i) => {
          const y = 75 - Math.min(i, 7 - i) * 9;
          return (
            <g key={x}>
              <path d={`M60 ${y}C${x} ${y} ${x} 51 ${x} 38`} fill="none" stroke="#B68A44" strokeWidth="3" strokeLinecap="round" />
              <path d={`M${x-3} 37h6v-12h-6Z`} fill="#F4DCAD" stroke="#BDA477" strokeWidth=".6" />
              <g className="beseder-chanukah-progress-flame" style={{ opacity: i >= 8 - Math.floor(rate * 8) ? 1 : 0 }}>
                <path d={`M${x} 10Q${x+7} 19 ${x} 23Q${x-7} 21 ${x} 10Z`} fill="#F3B856" />
              </g>
            </g>
          );
        })}
        <rect x="57" y="13" width="6" height="13" rx="1" fill="#F4DCAD" stroke="#BDA477" strokeWidth=".6" />
        <path className="beseder-chanukah-progress-flame" d="M60 0Q68 8 60 12Q52 10 60 0Z" fill="#F3B856" style={{ opacity: rate > 0 ? 1 : 0 }} />
      </svg>
      <div className="beseder-choshen-gems" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="beseder-choshen-gem" data-lit={i < illuminated ? "true" : "false"} />
        ))}
      </div>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
function DailyEncouragementCard({ date }: { date: Date }) {
  const [quote, setQuote] = useState<ReturnType<typeof getDailyEncouragement> | null>(null);
  useEffect(() => { setQuote(getDailyEncouragement(date)); }, [date]);

  return (
    <div className="rounded-xl border border-line bg-white px-3 py-3 md:px-4">
      <blockquote className="border-l-2 border-[#b79560] pl-3 font-serif text-base leading-relaxed text-slate-800">{quote?.text??" "}</blockquote>
      {quote&&<p className="mt-2 pl-3 text-xs text-text-muted"><span className="font-semibold text-slate-700">{quote.attribution}</span>{quote.source?" · "+quote.source:""}</p>}
    </div>
  );
}

const NO_EVENTS: GoogleEvent[] = [];

export function DayFocus({
  googleEvents = NO_EVENTS,
  devicePrefs,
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
  useEffect(()=>setChecklistExpanded(devicePrefs?.checklistInitiallyOpen??false),[devicePrefs?.checklistInitiallyOpen]);
  function toggleChecklist(){setChecklistExpanded(v=>!v);}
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
    .flatMap(a => {
      const block = loggedBlock(a, isoDate);
      if (block) return [block];
      return a.date === isoDate && !a.skipped && a.scheduledTime ? [a] : [];
    })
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
      {zmanimOpen && zmanim && <dialog ref={zmanDialogRef} aria-labelledby="zmanim-title" onCancel={e=>{e.preventDefault();setZmanimOpen(false);}} onClick={e=>{if(e.target===e.currentTarget)setZmanimOpen(false);}} className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none rounded-t-2xl border-0 bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/35 md:inset-0 md:m-auto md:max-w-md md:rounded-2xl"><div className="flex max-h-[82dvh] flex-col"><div className="border-b border-line px-4 py-3"><div className="flex items-center justify-between"><h2 id="zmanim-title" className="text-lg font-bold">Zmanim</h2><button type="button" onClick={()=>setZmanimOpen(false)} aria-label="Close zmanim" className="flex h-11 w-11 items-center justify-center"><X className="h-5 w-5"/></button></div><p className="text-xs text-text-muted">{date.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})} · {zmanim.tzid.replaceAll("_"," ")}</p>{selectedZman && <p className="mt-1 text-sm font-semibold text-brand">{zmanDisplayLabel(selectedZman)}</p>}</div><div className="min-h-0 overflow-y-auto overscroll-contain px-4"><p className="py-2 text-xs text-text-muted">The timeline stripe and current morning deadline rules use GRA. MGA below uses fixed 72-minute dawn/nightfall; other calculations exist.</p>{getZmanDisplayTimes(zmanim).map((item,i)=><div key={i} className={cn("flex min-h-11 items-center gap-2 border-t border-line/50 py-2",selectedZman && item.label===zmanDisplayLabel(selectedZman) && "bg-brand-soft")}><span className="calendar-zman-color h-2.5 w-2.5 shrink-0 rounded-full" data-zman-color={item.color} style={{backgroundColor:item.color}}/><span className="min-w-0 flex-1 text-sm font-medium">{item.label}</span><span className="shrink-0 text-sm font-semibold tabular-nums">{formatZmanTime(item.time,zmanim.tzid,timeFormat)}</span></div>)}</div><p className="border-t border-line px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-xs text-text-muted">Calculated times; follow your local luach and minhag. The stripe marks the interval after each displayed boundary, not a ruling on twilight.</p></div></dialog>}
      <div className="order-first min-w-0 md:hidden">
        <button type="button" onClick={toggleChecklist} aria-expanded={checklistExpanded} aria-controls="mobile-daily-checklist" className="checklist-summary w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-left">
          <span className="flex min-h-7 items-center gap-2 text-sm font-semibold text-slate-800"><ListChecks className="h-4 w-4 text-brand" aria-hidden="true"/> Daily goals <span className="ml-auto text-xs tabular-nums text-slate-500">{occurrences.filter(o=>o.completed).length}/{occurrences.length} done</span><ChevronDown className={cn("h-4 w-4 text-slate-500",checklistExpanded&&"rotate-180")}/></span>
          <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-brand" style={{width: (occurrences.length ? 100 * occurrences.filter(o=>o.completed).length / occurrences.length : 0) + "%"}}/></span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-slate-500"><span>{occurrences.filter(o=>!o.completed && !o.assignment?.scheduledTime).length} left to schedule</span></span>
        </button>
      </div>
      <div className="order-2 min-w-0 xl:order-none">
        <DayTimeline
          googleEvents={googleEvents}
          timelineStart={devicePrefs?.timelineStart} showZmanimStripe={devicePrefs?.showZmanimStripe}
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
          completedInitiallyOpen={devicePrefs?.completedInitiallyOpen}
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
      {(devicePrefs?.showNotes!==false||devicePrefs?.showInspiration!==false)&&<div className="order-3 flex min-w-0 flex-col gap-2 md:gap-4 xl:order-none">
        {devicePrefs?.showNotes!==false&&<>
        <button type="button" onClick={()=>setNotesExpanded(v=>!v)} aria-expanded={notesExpanded} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 md:hidden"><span className="flex items-center gap-2"><NotebookPen className="h-4 w-4 text-brand"/>Notes</span><ChevronDown className={cn("h-4 w-4",notesExpanded&&"rotate-180")}/></button>
        <div className={cn("min-w-0 md:order-2 md:block",!notesExpanded&&"hidden")}><DayScratchpad isoDate={isoDate} className="flex-1"/></div>
        </>}{devicePrefs?.showInspiration!==false&&<>
        <button type="button" onClick={()=>setInspirationExpanded(v=>!v)} aria-expanded={inspirationExpanded} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 md:hidden"><span className="flex items-center gap-2"><Quote className="h-4 w-4 text-brand"/>Daily inspiration</span><ChevronDown className={cn("h-4 w-4",inspirationExpanded&&"rotate-180")}/></button>
        <div className={cn("md:order-1 md:block",!inspirationExpanded&&"hidden")}><DailyEncouragementCard date={date}/></div></>}
      </div>}
    </div>
  );
}
