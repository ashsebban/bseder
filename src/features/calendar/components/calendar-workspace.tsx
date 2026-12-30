"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/cn";
import { useGoogleEvents } from "@/features/google-calendar/hooks/use-google-events";
import { eventsOn } from "@/features/google-calendar/lib/events";
import { useRouter } from "next/navigation";
import { useCalendarRouterState } from "@/features/calendar/hooks/use-calendar-router-state";
import { getRelativeDayLabel, startOfDay } from "@/lib/date";
import { getHebrewYearLabel } from "@/features/calendar/lib/jewish-times";
import { resolveAssignmentsForAction, suggestedAssignmentAmount } from "@/features/calendar/lib/assignment-actions";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { getUpcomingDays } from "@/features/shabbos/lib/shabbos-times";
import { dayText, startOfMonth, endOfMonth, toIsoDate } from "@/lib/date";
import { resolveLocation, getCalendarLocationByKey } from "@/features/calendar/lib/locations";
import { buildMonthView, buildWeekView, getViewTitle } from "@/features/calendar/lib/view-models";
import { CalendarHeader } from "@/features/calendar/components/calendar-header";
import { monthHebrewMonths } from "@/features/calendar/lib/month-display";
import { MonthGrid } from "@/features/calendar/components/month-grid";
import { WeekGrid } from "@/features/calendar/components/week-grid";
import { DayFocus } from "@/features/calendar/components/day-focus";
import { OccurrenceItem, PlanOccurrenceContext } from "@/features/planner/components/occurrence-item";
import { findPrayerGoal } from "@/features/shuls/lib/prayer-completion";
import {
  buildGoalOccurrencesForDate,
  sortGoalOccurrences,
} from "@/features/calendar/lib/goal-occurrences";
import { getGoalTimePlacementForTime, getGoalTimeWindowBands, MAARIV_GOAL_ID, type GoalTimeWindowBand } from "@/features/calendar/lib/goal-time-window";
import { getGoalOccurrenceDateForPlannerDate } from "@/features/calendar/lib/goal-day";
import { useDevicePreferences } from "@/features/settings/hooks/use-device-preferences";
import { useSyncedCalendarPreferences } from "@/features/settings/hooks/use-synced-calendar-preferences";
import {
  DndContext,
  DragOverlay,
  type Modifier,
  pointerWithin,
  rectIntersection,
  useSensor, useSensors, MouseSensor, TouchSensor,
  type DragEndEvent,
  type DragStartEvent,
  type DragMoveEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { DrawerGoalTray } from "@/features/planner/components/goal-tray";
import { MobileGoalSheet } from "@/features/calendar/components/mobile-goal-sheet";
import { SyncPausedBanner } from "@/features/goals/components/sync-paused-banner";
import { AddButton } from "@/components/ui/add-button";
import { MobileAddMenu } from "@/features/calendar/components/mobile-add-menu";
import { isPrebuiltGoal } from "@/features/goals/lib/prebuilt-goals";
import { CompletionSheet } from "./completion-sheet";
import { MobileCalendarActionSheet } from "@/features/calendar/components/mobile-calendar-action-sheet";
import { type DayAssignment } from "@/features/planner/lib/day-assignment-store";
import { parseSessionGroupActionId } from "@/features/planner/lib/day-assignment-groups";
import type { Goal } from "@/features/goals/types/goal";
import { computePeriodKey } from "@/features/planner/lib/period-key";
import { computeRemainingCapacity } from "@/features/planner/lib/assignment-rules";
import { getDailyBacklogEntries } from "@/features/goals/lib/daily-backlog";
import { Drawer } from "@/components/ui/drawer";
import type { CalendarDayMetadata } from "@/features/calendar/types/calendar";
import { CalendarMetaPills, buildCalendarMetaPills } from "@/features/planner/components/calendar-meta-pills";
import { PlannerModalCard } from "@/features/planner/components/planner-modal-card";
import { TaskListEmptyState } from "@/features/planner/components/inline-add-task";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { useCalendarData } from "@/features/calendar/hooks/use-calendar-data";
import { timelineDropStart, type TimelineDragPreview } from "@/features/calendar/lib/timeline-drag";
import { validateSchedule, goalMinutes, prayerMinutes } from "@/features/calendar/lib/schedule-rules";


function getTimelineDropMinutes(event: Pick<DragEndEvent, "active" | "over">, slotMinutes: number, snapMins: number, duration: number): number | null {
  const existing = String(event.active.id).startsWith("timeline:");
  return timelineDropStart(slotMinutes, snapMins, duration,
    existing ? event.active.rect.current.translated?.top : undefined,
    existing ? event.over?.rect.top : undefined);
}
function toTimeString(minutes: number): string {
  return Math.floor(minutes / 60).toString().padStart(2,"0") + ":" + (minutes % 60).toString().padStart(2,"0");
}

function getGoalIdFromDragId(dragId: string): string | null {
  if (dragId.startsWith("daily:")) return dragId.slice("daily:".length);
  if (dragId.startsWith("weekly:")) {
    const rest = dragId.slice("weekly:".length);
    const lastColon = rest.lastIndexOf(":");
    return lastColon === -1 ? rest : rest.slice(0, lastColon);
  }
  if (
    dragId.startsWith("assignment:") ||
    dragId.startsWith("timeline:") ||
    dragId.startsWith("checklist-collapsed:")
  ) {
    return null;
  }
  return dragId;
}

function getAssignmentIdFromDragId(dragId: string): string | null {
  if (dragId.startsWith("assignment:")) return dragId.slice("assignment:".length);
  if (dragId.startsWith("checklist-collapsed:")) return dragId.slice("checklist-collapsed:".length);
  if (dragId.startsWith("timeline:")) return dragId.slice("timeline:".length);
  return null;
}

function getEventClientPoint(event: Event | null): { x: number; y: number } | null {
  if (!event) return null;
  if (event instanceof MouseEvent || event instanceof PointerEvent) {
    return { x: event.clientX, y: event.clientY };
  }
  if (event instanceof TouchEvent) {
    const touch = event.touches[0] ?? event.changedTouches[0];
    if (!touch) return null;
    return { x: touch.clientX, y: touch.clientY };
  }
  return null;
}

const overlayNearPointerModifier: Modifier = ({
  activatorEvent,
  activeNodeRect,
  overlayNodeRect,
  transform,
}) => {
  if (!activeNodeRect || !overlayNodeRect) return transform;
  const point = getEventClientPoint(activatorEvent);
  if (!point) return transform;

  const initialOffsetX = point.x - activeNodeRect.left;
  const initialOffsetY = point.y - activeNodeRect.top;
  const desiredOffsetX = Math.min(26, Math.max(14, overlayNodeRect.width * 0.18));
  const desiredOffsetY = Math.min(
    overlayNodeRect.height - 8,
    Math.max(12, overlayNodeRect.height * 0.55),
  );

  return {
    ...transform,
    x: transform.x + (initialOffsetX - desiredOffsetX),
    y: transform.y + (initialOffsetY - desiredOffsetY),
  };
};

function getPreferredMonthDate(droppedIsoDate: string, preferredMonthDay: "first" | "last" | number): string {
  const dropped = new Date(droppedIsoDate + "T00:00:00");
  if (preferredMonthDay === "first") return toIsoDate(startOfMonth(dropped));
  if (preferredMonthDay === "last") return toIsoDate(endOfMonth(dropped));
  const clamped = Math.min(preferredMonthDay as number, endOfMonth(dropped).getDate());
  return toIsoDate(new Date(dropped.getFullYear(), dropped.getMonth(), clamped));
}

function getLibraryPlanDate(goal: Goal, isoDate: string): string {
  if (goal.cadence === "monthly" && goal.preferredMonthDay !== undefined && !(goal.type === "quantified" && goal.targetUnit)) {
    return getPreferredMonthDate(isoDate, goal.preferredMonthDay);
  }
  return isoDate;
}

function AmountPrompt({
  goal,
  dayLabel,
  onConfirm,
  onCancel,
  maxAmount,
  defaultAmount,
  title,
  actionLabel = "Save",
}: {
  goal: Goal;
  dayLabel: string;
  onConfirm: (amount: number) => void;
  onCancel: () => void;
  maxAmount?: number;
  defaultAmount?: number;
  title?: string;
  actionLabel?: string;
}) {
  const [value, setValue] = useState(() => {
    const raw = defaultAmount ?? 1;
    const clamped = maxAmount !== undefined ? Math.min(maxAmount, Math.max(1, raw)) : Math.max(1, raw);
    return String(clamped);
  });
  const clamp = (n: number) => Math.min(maxAmount ?? Infinity, Math.max(1, n));
  return (
    <PlannerModalCard
      title={title ?? `How many ${goal.targetUnit ?? "units"}?`}
      subtitle={<>{goal.title} → {dayLabel}</>}
      onClose={onCancel}
      widthClassName="w-72"
      actions={[
        { label: "Cancel", onClick: onCancel, variant: "secondary" },
        {
          label: actionLabel,
          onClick: () => onConfirm(clamp(Number(value) || 1)),
          variant: "primary",
          disabled: maxAmount === 0,
        },
      ]}
    >
      {maxAmount === 0 ? (
        <p className="mt-4 text-[12px] text-text-muted">
          There&apos;s nothing left to enter for this session.
        </p>
      ) : (
        <div className="mt-4 flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={maxAmount}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onConfirm(clamp(Number(value) || 1));
              if (e.key === "Escape") onCancel();
            }}
            className="w-24 rounded-lg border border-line px-3 py-2 text-[13px] font-semibold text-text focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/15"
            autoFocus
          />
          {goal.targetUnit && (
            <span className="text-[12px] text-text-muted">{goal.targetUnit}</span>
          )}
          {maxAmount !== undefined && (
            <span className="text-[11px] text-text-muted">max {maxAmount}</span>
          )}
        </div>
      )}
    </PlannerModalCard>
  );
}

function CapBlockedPrompt({
  goal,
  onEditPolicy,
  onDismiss,
}: {
  goal: Goal;
  onEditPolicy: () => void;
  onDismiss: () => void;
}) {
  const cadenceLabel: Record<string, string> = { weekly: "week", monthly: "month", yearly: "year" };
  const period = cadenceLabel[goal.cadence] ?? "period";
  const effectiveCap = (goal.target ?? 0) + (goal.backlog ?? 0);
  const unit = goal.targetUnit ?? "unit";
  return (
    <PlannerModalCard
      title={`All planned for this ${period}`}
      subtitle={(
        <>
          <span className="font-semibold">{goal.title}</span> already has {effectiveCap} {unit}
          {effectiveCap !== 1 ? "s" : ""} planned — the full {period}ly allocation.
        </>
      )}
      onClose={onDismiss}
      widthClassName="w-80"
      actions={[
        { label: "Dismiss", onClick: onDismiss, variant: "secondary" },
        { label: "Edit Policy", onClick: onEditPolicy, variant: "primary" },
      ]}
    >
      <p className="mt-2 text-[12px] text-text-muted">
        To add more, update the cap in your goal settings.
      </p>
    </PlannerModalCard>
  );
}

function DayPanelContent({
  preferences,
  date,
  metadata,
  goals,
  dayAssignments,
  onToggleAssignment,
  onToggleDate,
  goalOrder,
  onReorderGoals,
  onNavigate,
  onRenameGoal,
}: {
  preferences: CalendarPreferences;
  date: Date;
  metadata?: CalendarDayMetadata;
  goals: Goal[];
  dayAssignments: DayAssignment[];
  onToggleAssignment: (id: string) => void;
  onToggleDate: (goalId: string, isoDate: string) => void;
  goalOrder: string[];
  onReorderGoals: (prev: string[], next: string[]) => void;
  onNavigate: () => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
}) {
  const iso = toIsoDate(date);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const backlogToday = toIsoDate(now);
  const zmanim = useMemo(() => {
    const location = resolveLocation(preferences);
    return location ? computeDayZmanim(date, location, preferences.timeFormat) ?? undefined : undefined;
  }, [date, preferences]);
  const backlogEntriesByGoal = useMemo(
    () => new Map(goals.map((goal) => [goal.id, getDailyBacklogEntries(goal, new Date())])),
    [goals, backlogToday],
  );
  const allItems = sortGoalOccurrences(
    buildGoalOccurrencesForDate({
      date,
      goals,
      dayAssignments,
    }),
    goalOrder,
  );

  const itemIds = [...new Set(allItems.map((i) => i.goal.id))];
  const timePills = buildCalendarMetaPills(metadata);

  return (
    <div className="flex flex-col gap-5">
      {/* Hebrew date + zmanim */}
      {metadata && (
        <div className="flex flex-wrap items-center gap-2">
          {metadata.hebrewDateLabel && (
            <span className="text-[13px] font-semibold text-text-muted">{metadata.hebrewDateLabel}</span>
          )}
          <CalendarMetaPills pills={timePills} density="inline" orientation="horizontal" align="start" />
        </div>
      )}

      {/* Goals for this day */}
      <div className="flex flex-col gap-2">
        {allItems.length === 0 ? (
          <TaskListEmptyState message="No goals scheduled — drag from the Goal Library" className="text-[13px]" />
        ) : (
          <>{allItems.map((item) => (
            <OccurrenceItem
              key={item.id}
              item={item}
              density="compact"
              isToday={iso === backlogToday}
              now={now}
              zmanim={zmanim}
              timeFormat={preferences.timeFormat}
              missedBehavior={preferences.missedBehavior}
              allIds={itemIds}
              onToggle={() => item.source === "assignment"
                ? onToggleAssignment(item.actionId)
                : onToggleDate(item.goal.id, item.occurrenceDate)}
              onReorderGoals={onReorderGoals}
              onRenameGoal={onRenameGoal}
              backlogEntries={backlogEntriesByGoal.get(item.goal.id)}
              onResolveBacklogDate={onToggleDate}
            />
          ))}</>
        )}
      </div>

      {/* Open full day view */}
      <button
        type="button"
        onClick={onNavigate}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-brand/20 bg-brand/[0.06] py-2.5 text-[13px] font-semibold text-brand transition hover:bg-brand/10"
      >
        Open Day View
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M5 2.5L9.5 7L5 11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}


export function CalendarWorkspace({
  initialPreferences,
  storageScope,
}: {
  initialPreferences?: Partial<CalendarPreferences>;
  storageScope: string;
}) {
  const router = useRouter();
  const calendar = useCalendarRouterState();
  const { preferences, updatePreference } = useSyncedCalendarPreferences(initialPreferences, storageScope);
  const {prefs:devicePrefs}=useDevicePreferences(storageScope);
  const today = startOfDay(new Date());

  const {
    goals,
    assignments: plannerDayAssignments,
    goalOrder,
    metadataByDate,
    excludedByGoal,
    amountPrompt,
    capBlockedGoal,
    assign,
    assignWithTime,
    assignReplacing,
    assignAlreadyCompleted,
    unassign,
    moveAssignment,
    toggleAssignment,
    toggleDate,
    logRequest, finishLog,
    setScheduledTime,
    unscheduleAssignment,
    setDuration,
    reorderGoals,
    renameGoal,
    addTask,
    confirmAmountPrompt,
    clearPending,
    openCapBlockedModal,
    openAssignmentModal,
    syncTimeCaveatFollowup,
    syncError, retrySync,
  } = useCalendarData({ storageScope, calendar, preferences });

  const [sidePanelDate, setSidePanelDate] = useState<Date | null>(null);

  // Desktop preference is independent of the transient mobile planning sheet.
  const [trayOpen, setTrayOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const [mobileAction, setMobileAction] = useState<"task" | "schedule" | null>(null);
  const [initialTaskTime,setInitialTaskTime] = useState<string>();
  const [scheduleAssignmentId, setScheduleAssignmentId] = useState<string>();
  const [focusAssignmentId, setFocusAssignmentId] = useState(calendar.focusAssignmentId);
  const [isPhone, setIsPhone] = useState(false);
  const [nowRequest, setNowRequest] = useState(0);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => { setIsPhone(query.matches); if (!query.matches) { setMobileSheetOpen(false); setMobileAddOpen(false); setMobileAction(null); } };
    update();
    query.addEventListener("change", update);
    try { setTrayOpen(localStorage.getItem("goal-tray-open") === "true"); } catch { /* storage unavailable */ }
    return () => query.removeEventListener("change", update);
  }, []);
  const desktopTrayOpen = trayOpen && !isPhone;
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [timelinePreview, setTimelinePreview] = useState<TimelineDragPreview | null>(null);
  const [dragNotice, setDragNotice] = useState("");
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  );

  const dayZmanim = useMemo(() => {
    if (calendar.view !== "day") return null;
    const location = resolveLocation(preferences);
    if (!location) return null;
    return computeDayZmanim(calendar.selectedDate, location, preferences.timeFormat);
  }, [calendar.view, calendar.selectedDateIso, preferences.locationKey, preferences.customLocation, preferences.timeFormat]);

  // Zmanim for today — used in week view to dim expired goals in the today column
  const todayZmanim = useMemo(() => {
    if (calendar.view !== "week") return null;
    const location = resolveLocation(preferences);
    if (!location) return null;
    return computeDayZmanim(today, location, preferences.timeFormat);
  }, [calendar.view, preferences.locationKey, preferences.customLocation, preferences.timeFormat]);

  const headerZmanim = useMemo(() => {
    const location = resolveLocation(preferences);
    if (!location) return null;
    return computeDayZmanim(today, location, preferences.timeFormat);
  }, [today, preferences.locationKey, preferences.customLocation, preferences.timeFormat]);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveGoalId(event.active.id as string);
    setTimelinePreview(null);
    setDragNotice("");
  }, []);

  const getPlacement = useCallback((event: Pick<DragEndEvent, "active" | "over">): TimelineDragPreview | null => {
    const target = String(event.over?.id ?? "");
    if (!target.startsWith("time-slot:")) return null;
    const id = String(event.active.id);
    const assignmentId = getAssignmentIdFromDragId(id);
    const assignment = assignmentId ? plannerDayAssignments.find(a => a.id === assignmentId) : undefined;
    const goalId = assignment?.goalId ?? getGoalIdFromDragId(id);
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return null;
    const duration = assignment?.durationMins ?? (assignment?.scheduledTime
      ? preferences.timelineDefaultDurationMins
      : goalMinutes(goal.id, calendar.selectedDateIso, preferences.timelineDefaultDurationMins));
    const start = getTimelineDropMinutes(event, Number(target.slice("time-slot:".length)), preferences.timelineSnapMins, duration);
    if (start === null) return null;
    const blocked = getGoalTimePlacementForTime(goal, dayZmanim ?? undefined, toTimeString(start)).kind === "blocked";
    return { title: goal.title, start, duration, blocked };
  }, [calendar.selectedDateIso, plannerDayAssignments, goals, preferences.timelineSnapMins, preferences.timelineDefaultDurationMins, dayZmanim]);

  const updateTimelinePreview = useCallback((event: DragMoveEvent | DragOverEvent) => {
    const next = getPlacement(event);
    setTimelinePreview(prev => prev?.start === next?.start && prev?.duration === next?.duration && prev?.title === next?.title && prev?.blocked === next?.blocked ? prev : next);
  }, [getPlacement]);

  const activeDragWindowBands = useMemo((): GoalTimeWindowBand[] => {
    if (!activeGoalId || calendar.view !== "day") return [];
    const assignmentId = getAssignmentIdFromDragId(activeGoalId);
    const assignment = assignmentId ? plannerDayAssignments.find((a) => a.id === assignmentId) : null;
    const goalId = assignment?.goalId ?? getGoalIdFromDragId(activeGoalId);
    const goal = goalId ? goals.find((g) => g.id === goalId) : null;
    if (!goal) return [];
    return getGoalTimeWindowBands(goal, dayZmanim ?? undefined);
  }, [activeGoalId, goals, plannerDayAssignments, dayZmanim, calendar.view]);

  const planLibraryGoal = useCallback((goalId: string, isoDate: string) => {
    const goal = goals.find((g) => g.id === goalId);
    if (!goal) return;

    const periodKey = computePeriodKey(goal.cadence, new Date(isoDate + "T00:00:00"));

    // noGettingAhead: compute remaining capacity for all capped goals
    if (goal.noGettingAhead && goal.target !== undefined) {
      const remaining = computeRemainingCapacity(goal, plannerDayAssignments, calendar.selectedDate);
      if (remaining <= 0) {
        openCapBlockedModal(goalId);
        return;
      }
      if (goal.type === "quantified" && goal.targetUnit) {
        openAssignmentModal({ goalId, isoDate, maxAmount: remaining, suggestedAmount: suggestedAssignmentAmount(goal) });
        return;
      }
      if (goal.cadence === "monthly" && goal.preferredMonthDay !== undefined) {
        assign(goalId, getPreferredMonthDate(isoDate, goal.preferredMonthDay), undefined, periodKey);
      } else {
        assign(goalId, isoDate, undefined, periodKey);
      }
      return;
    }

    if (goal.type === "quantified" && goal.targetUnit) {
      openAssignmentModal({ goalId, isoDate, suggestedAmount: suggestedAssignmentAmount(goal) });
    } else if (goal.cadence === "monthly" && goal.preferredMonthDay !== undefined) {
      assign(goalId, getPreferredMonthDate(isoDate, goal.preferredMonthDay), undefined, periodKey);
    } else {
      assign(goalId, isoDate, undefined, periodKey);
    }
  }, [goals, plannerDayAssignments, calendar.selectedDate, assign, openAssignmentModal, openCapBlockedModal]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    setActiveGoalId(null);
    setTimelinePreview(null);
    const activeId = event.active.id as string;

    const isoDate = event.over?.id as string | undefined;

    // Drop onto a timeline time slot (day view)
    if (typeof isoDate === "string" && isoDate.startsWith("time-slot:")) {
      const placement = getPlacement(event);
      if (!placement || placement.blocked) {
        setDragNotice(placement?.blocked ? "That time is outside the goal’s allowed window. Nothing was moved." : "This item could not be scheduled here.");
        return;
      }
      const timeStr = toTimeString(placement.start);
      const dayIso = toIsoDate(calendar.selectedDate);

      const applyPlacementCaveat = (goal: Goal) => {
        const placement = getGoalTimePlacementForTime(goal, dayZmanim ?? undefined, timeStr);
        if (placement.kind === "blocked") return false;
        if (placement.caveat) syncTimeCaveatFollowup(dayIso, placement.caveat);
        else if (goal.id === MAARIV_GOAL_ID) syncTimeCaveatFollowup(dayIso, null);
        return true;
      };

      if (activeId.startsWith("assignment:") || activeId.startsWith("timeline:")) {
        const assignmentId = activeId.startsWith("assignment:")
          ? activeId.slice("assignment:".length)
          : activeId.slice("timeline:".length);
        const assignment = plannerDayAssignments.find((a) => a.id === assignmentId);
        const goal = assignment ? goals.find((g) => g.id === assignment.goalId) : undefined;
        if (goal && !applyPlacementCaveat(goal)) return;
        // Generated assignments are synced into dayAssignments via the useLayoutEffect equality
        // check — setScheduledTime finds them there. Calling assignWithTime instead triggers a
        // false-duplicate rejection in assign() that silently drops the drop.
        setScheduledTime(assignmentId, timeStr, { duration: placement.duration, venue: assignment?.location });
      } else if (activeId.startsWith("daily:")) {
        // Checklist goal dragged to timeline → create a scheduled assignment.
        // If the goal is already done for this date, keep it done and just add the time visualization.
        const goalId = activeId.slice("daily:".length);
        const goal = goals.find((g) => g.id === goalId);
        if (!goal) return;
        if (!applyPlacementCaveat(goal)) return;
        const periodKey = goal.cadence === "daily"
          ? undefined
          : computePeriodKey(goal.cadence, new Date(dayIso + "T00:00:00"));
        const occurrenceDate = getGoalOccurrenceDateForPlannerDate(goal, dayIso, {
          scheduledTime: timeStr,
          zmanim: dayZmanim,
        });
        const alreadyDone = goal.completedDates?.includes(occurrenceDate) ?? false;
        if (alreadyDone) {
          assignAlreadyCompleted(goalId, dayIso, periodKey, timeStr, placement.duration);
          return;
        }
        assignWithTime(goalId, dayIso, timeStr, placement.duration);
      } else {
        const goalId = activeId;
        const goal = goals.find((g) => g.id === goalId);
        if (!goal) return;
        if (!applyPlacementCaveat(goal)) return;
        assignWithTime(goalId, dayIso, timeStr, placement.duration);
      }
      return;
    }

    // Assignment drag → move to new day (blocked if goal is locked)
    if (
      activeId.startsWith("assignment:") ||
      activeId.startsWith("timeline:") ||
      parseSessionGroupActionId(activeId) !== null
    ) {
      const assignmentId = activeId.startsWith("assignment:")
        ? activeId.slice("assignment:".length)
        : activeId.startsWith("timeline:")
          ? activeId.slice("timeline:".length)
          : activeId;
      if (isoDate) {
        const assignments = resolveAssignmentsForAction(plannerDayAssignments, assignmentId);
        const assignment = assignments[0];
        const goal = assignment ? goals.find((g) => g.id === assignment.goalId) : undefined;
        if (!goal?.lockInDays) moveAssignment(assignmentId, isoDate);
      }
      return;
    }

    // Auto-scheduled weekly goal dragged from week grid → assign to single dropped day.
    // Records sourceIso as replacedAutoDate so WeekGrid can suppress that specific
    // preferred-day auto-show instead of globally suppressing all preferred days.
    // Format: "weekly:${goalId}:${sourceIso}"
    if (activeId.startsWith("weekly:")) {
      const rest = activeId.slice("weekly:".length);
      const lastColon = rest.lastIndexOf(":");
      const goalId = rest.slice(0, lastColon);
      const sourceIso = rest.slice(lastColon + 1);
      if (!isoDate || isoDate === sourceIso) return; // no-op if dropped on same day
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      if (goal.lockInDays) return; // locked — ignore cross-day drag
      const periodKey = computePeriodKey(goal.cadence, new Date(isoDate + "T00:00:00"));
      if (goal.type === "quantified" && goal.targetUnit) {
        const suggested = suggestedAssignmentAmount(goal);
        if (goal.noGettingAhead && goal.target !== undefined) {
          const remaining = computeRemainingCapacity(goal, plannerDayAssignments, calendar.selectedDate);
          const perDayTarget = Math.ceil(goal.target / (goal.activeDays?.length ?? 1));
          const effectiveRemaining = remaining + perDayTarget;
          if (effectiveRemaining < suggested) {
            openAssignmentModal({ goalId, isoDate, suggestedAmount: suggested, maxAmount: effectiveRemaining, replacedAutoDate: sourceIso });
            return;
          }
        }
        assign(goalId, isoDate, suggested, periodKey, sourceIso);
        return;
      }
      assignReplacing(goalId, isoDate, sourceIso);
      return;
    }

    // Goal pill drag → create assignment using the shared placement action.
    if (isoDate) planLibraryGoal(activeId, isoDate);
  }, [goals, plannerDayAssignments, preferences, dayZmanim, assign, assignWithTime, assignAlreadyCompleted, moveAssignment, setScheduledTime, openAssignmentModal, syncTimeCaveatFollowup, calendar.selectedDate, planLibraryGoal, getPlacement]);

  const title = getViewTitle(calendar.view, calendar.selectedDate, calendar.selectedDate, preferences.weekStartsOn);
  const month = buildMonthView(calendar.selectedDate, calendar.selectedDate, today, metadataByDate, preferences.weekStartsOn);
  const week = buildWeekView(calendar.selectedDate, today, metadataByDate, preferences.weekStartsOn);
  const googleRange = calendar.view === "day" ? [toIsoDate(calendar.selectedDate), toIsoDate(calendar.selectedDate)]
    : calendar.view === "week" ? [week.days[0]?.iso ?? null, week.days.at(-1)?.iso ?? null] : [null, null];
  const google = useGoogleEvents(storageScope, googleRange[0] ?? null, googleRange[1] ?? null);
  const relativeLabel = getRelativeDayLabel(calendar.selectedDate, today);
  const isMonthView = calendar.view === "month";
  const selectedLocation = getCalendarLocationByKey(preferences.locationKey);
  const locationLabel =
    selectedLocation?.label ??
    (preferences.customLocation?.label) ??
    null;
  const locationTimeZone =
    selectedLocation?.tzid ??
    preferences.customLocation?.tzid ??
    null;
  const hebrewYear = preferences.showHebrewDates
    ? getHebrewYearLabel(calendar.selectedDate)
    : undefined;
  const selectedIso = toIsoDate(calendar.selectedDate);
  const libraryGoals = goals.filter((goal) => {
    if (goal.adhoc || goal.status === "paused" || goal.status === "done") return false;
    if (!goal.endDate) return true;
    const todayIsoStr = toIsoDate(today);
    if (goal.startDate && todayIsoStr < goal.startDate) return false;
    if (todayIsoStr > goal.endDate) return false;
    // Calendar-only seasonal visibility: active window must include selected date.
    if (goal.startDate && selectedIso < goal.startDate) return false;
    if (selectedIso > goal.endDate) return false;
    return true;
  });
  const goalLibraryCount = libraryGoals.length;
  const searchOrigin = preferences.locationKey === "my-location" || preferences.locationKey === "zip"
    ? preferences.customLocation : getCalendarLocationByKey(preferences.locationKey);
  const planOccurrence = useCallback((iso: string, id: string) => {
    calendar.setSelectedDate(new Date(iso + "T00:00:00"));
    setSidePanelDate(null);
    setScheduleAssignmentId(id);
    setMobileAction("schedule");
  }, [calendar.setSelectedDate]);

  return (
    <PlanOccurrenceContext.Provider value={planOccurrence}>
    <div className={cn("flex min-w-0 flex-col gap-2 md:pb-0", calendar.view !== "day" && "pb-20", isMonthView ? "md:gap-5" : "md:gap-8")}>
      <SyncPausedBanner syncError={syncError} retrySync={retrySync} />
      <CalendarHeader
        view={calendar.view}
        onViewChange={(v) => {
          calendar.setView(v);
        }}
        onPrev={calendar.goToPrevious}
        onNext={calendar.goToNext}
        onToday={() => { calendar.jumpToToday(); setNowRequest(n => n + 1); }}
        onJumpToDate={(date) => {
          calendar.setSelectedDate(date);
        }}
        title={title.title}
        subtitle={isMonthView&&preferences.showHebrewDates?[monthHebrewMonths(month),hebrewYear].filter(Boolean).join(" · "):title.subtitle}
        selectedDate={calendar.selectedDate}
        hebrewYear={hebrewYear}
        hebrewDate={preferences.showHebrewDates?metadataByDate.get(selectedIso)?.hebrewDateLabel:undefined}
        locationLabel={locationLabel}
        locationTimeZone={locationTimeZone}
        timeFormat={preferences.timeFormat}
        zmanim={devicePrefs.showNextZman?headerZmanim:undefined}
        actionsSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { const next = !trayOpen; setTrayOpen(next); localStorage.setItem("goal-tray-open", String(next)); }}
              className={cn(
                "hidden h-9 items-center gap-2 rounded-full border px-3 text-xs font-semibold shadow-soft transition-colors md:inline-flex",
                trayOpen
                  ? "border-brand bg-brand text-onBrand theme-active"
                  : "border-line bg-surface/80 text-text-muted hover:border-brand/30 hover:bg-surface hover:text-brand",
              )}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>
              </svg>
              Goal library
              {goalLibraryCount > 0 && (
                <span className={cn("rounded-full px-1.5 py-px text-[11px] font-bold", trayOpen ? "bg-onBrand/20 text-onBrand" : "bg-brand-soft text-brand")}>
                  {goalLibraryCount}
                </span>
              )}
            </button>
          </div>
        }
      />

      {google.problem && <p role="status" className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm text-text">{google.problem}</p>}

      <div className={cn(
        "min-w-0 md:rounded-2xl md:bg-surfaceMuted md:p-3",
        activeGoalId ? "overflow-visible" : "overflow-hidden",
      )}>
        <DndContext
          sensors={sensors}
          collisionDetection={(args) => {
            const pointerCollisions = pointerWithin(args);
            return pointerCollisions.length > 0 ? pointerCollisions : rectIntersection(args).filter(c => !String(c.id).startsWith("time-slot:"));
          }}
          onDragStart={handleDragStart}
          onDragMove={updateTimelinePreview}
          onDragOver={updateTimelinePreview}
          onDragEnd={handleDragEnd}
          onDragCancel={() => { setActiveGoalId(null); setTimelinePreview(null); }}
        >
          <div className="flex min-w-0 flex-col gap-2 xl:flex-row">
            {/* Calendar content — always fills remaining space */}
            <div className={cn(
              "min-w-0 flex-1 md:rounded-2xl md:border md:border-line md:bg-surface md:shadow-sm",
              calendar.view === "day" ? "md:p-4" : calendar.view === "week" ? "md:p-4" : "overflow-hidden rounded-2xl border border-line bg-surface md:p-0",
            )}>
              {calendar.view === "month" ? (
                <>
                <MonthGrid
                  month={month}
                  onSelectDate={(d) => { calendar.setSelectedDate(d); setSidePanelDate(d); }}
                  onOpenDetails={(d) => { calendar.setSelectedDate(d); setSidePanelDate(d); }}
                  onDoubleClickDate={(d) => { calendar.setDateAndView(d, "day"); }}
                  showOutsideMonthDays={preferences.showOutsideMonthDays}
                  compactHebrew={devicePrefs.monthCompactHebrew}
                  highlightShabbos={devicePrefs.monthHighlightShabbos}
                  showHolidayLabels={devicePrefs.monthHolidayLabels}
                  showProgress={devicePrefs.monthGoalProgress}
                  weekStartsOn={preferences.weekStartsOn}
                />
                {devicePrefs.monthHolidayLabels && <UpcomingHolidays today={today} preferences={preferences} onSelect={date => calendar.setDateAndView(date, "day")} />}
                </>
              ) : null}
              {calendar.view === "week" ? (
                <WeekGrid
                  week={week}
                  googleEvents={google.events}
                  goals={goals}
                  onToggleDate={toggleDate}
                  planMode={desktopTrayOpen}
                  dayAssignments={plannerDayAssignments}
                  onToggleAssignment={toggleAssignment}
                  onRemoveAssignment={unassign}
                  onAddTask={addTask}
                  weekStartsOn={preferences.weekStartsOn}
                  goalOrder={goalOrder}
                  onReorderGoals={reorderGoals}
                  todayZmanim={todayZmanim ?? undefined}
                  onSelectDate={calendar.setSelectedDate}
                  onDoubleClickDate={(d) => { calendar.setDateAndView(d, "day"); }}
                  onRenameGoal={renameGoal}
                  missedBehavior={preferences.missedBehavior}
                />
              ) : null}
              {calendar.view === "day" ? (
                <DayFocus
                  googleEvents={google.events}
                  devicePrefs={devicePrefs}
                  date={calendar.selectedDate}
                  relativeLabel={relativeLabel}
                  goals={goals}
                  dayAssignments={plannerDayAssignments}
                  metadata={metadataByDate.get(toIsoDate(calendar.selectedDate))}
                  onToggleDate={toggleDate}
                  onToggleAssignment={toggleAssignment}
                  onRemoveAssignment={unassign}
                  onUnscheduleAssignment={unscheduleAssignment}
                  onAddTask={addTask}
                  onNavigateToDate={(d) => { calendar.setDateAndView(d, "day"); }}
                  zmanim={dayZmanim ?? undefined}
                  timeFormat={preferences.timeFormat}
                  timelineSnapMins={preferences.timelineSnapMins}
                  timelineDefaultDurationMins={preferences.timelineDefaultDurationMins}
                  onSetDuration={setDuration}
                  goalOrder={goalOrder}
                  onReorderGoals={reorderGoals}
                  onRenameGoal={renameGoal}
                  missedBehavior={preferences.missedBehavior}
                  activeDragWindowBands={timelinePreview ? undefined : activeDragWindowBands}
                  timelinePreview={timelinePreview}
                  dragNotice={dragNotice}
                  onOpenSchedule={(id) => { setScheduleAssignmentId(id); setMobileAction("schedule"); }}
                  onAddAtTime={(time) => { setInitialTaskTime(time); setScheduleAssignmentId(undefined); setMobileAction("task"); }}
                  focusAssignmentId={focusAssignmentId}
                  isPhone={isPhone}
                  closeGoals={!!amountPrompt || !!capBlockedGoal || !!mobileAction}
                  nowRequest={nowRequest}
                  locationLabel={locationLabel}
                />
              ) : null}
            </div>

            {/* Side drawer — slides in from the right */}
            <div className={cn(
              "min-w-0 shrink-0 transition-all duration-300 ease-in-out xl:overflow-hidden",
              desktopTrayOpen ? "hidden md:block md:w-full xl:w-72" : "hidden xl:block xl:w-0",
            )}>
              <div className="flex w-full flex-col rounded-2xl xl:w-72 border border-line bg-surface shadow-sm">
                <div className="flex items-center px-4 py-3">
                  <span className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-semibold text-text">
                    Goal Library
                    {goalLibraryCount > 0 && (
                      <span className="rounded-full bg-info/10 px-2 py-0.5 text-[11px] font-bold text-info">{goalLibraryCount}</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => { setTrayOpen(false); localStorage.setItem("goal-tray-open", "false"); }}
                    className="rounded-md p-1 text-text-muted transition-colors hover:text-text-muted"
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
                <div className="border-t border-line px-4 pb-4 pt-3 xl:max-h-[calc(100dvh-12rem)] xl:overflow-y-auto xl:overscroll-contain" >
                  <DrawerGoalTray
                    goals={goals}
                    dayAssignments={plannerDayAssignments}
                    selectedDate={calendar.selectedDate}
                    view={calendar.view === "month" ? "month" : "week"}
                    weekStartsOn={preferences.weekStartsOn}
                    onRenameGoal={renameGoal}
                    onToggleDate={toggleDate}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cap-blocked dialog */}
          {capBlockedGoal && (
            <CapBlockedPrompt
              goal={capBlockedGoal}
              onEditPolicy={() => { clearPending(); router.push("/goals"); }}
              onDismiss={clearPending}
            />
          )}

          {/* Amount prompt for quantified goal flows */}
          {amountPrompt && (() => {
            if (amountPrompt.kind === "assignment") {
              const goal = goals.find((g) => g.id === amountPrompt.goalId);
              const day = new Date(amountPrompt.isoDate + "T00:00:00");
              if (!goal || Number.isNaN(day.getTime())) return null;
              return (
                <AmountPrompt
                  goal={goal}
                  dayLabel={day.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
                  defaultAmount={amountPrompt.suggestedAmount}
                  maxAmount={amountPrompt.maxAmount}
                  actionLabel="Plan"
                  onConfirm={confirmAmountPrompt}
                  onCancel={clearPending}
                />
              );
            }

            if (amountPrompt.kind === "completion") {
              const completionAssignment = plannerDayAssignments.find((a) => a.id === amountPrompt.id);
              const goal = goals.find((g) => g.id === completionAssignment?.goalId);
              if (!goal) return null;
              return (
                <AmountPrompt
                  goal={goal}
                  dayLabel={amountPrompt.date}
                  defaultAmount={amountPrompt.defaultAmount}
                  maxAmount={completionAssignment?.targetAmount ?? amountPrompt.defaultAmount}
                  actionLabel="Complete"
                  onConfirm={confirmAmountPrompt}
                  onCancel={clearPending}
                />
              );
            }

            const goal = goals.find((g) => g.id === amountPrompt.goalId);
            if (!goal) return null;
            return (
              <AmountPrompt
                goal={goal}
                dayLabel={amountPrompt.isoDate}
                defaultAmount={amountPrompt.defaultAmount}
                actionLabel="Complete"
                onConfirm={confirmAmountPrompt}
                onCancel={clearPending}
              />
            );
          })()}

          {/* DragOverlay renders in a portal at body root — escapes all overflow containers */}
          <DragOverlay dropAnimation={null} modifiers={[overlayNearPointerModifier]}>
            {activeGoalId && !timelinePreview ? (() => {
              const assignmentId = getAssignmentIdFromDragId(activeGoalId);
              const assignment = assignmentId
                ? plannerDayAssignments.find((entry) => entry.id === assignmentId)
                : null;
              const goalId = assignment?.goalId ?? getGoalIdFromDragId(activeGoalId);
              const g = goalId ? goals.find((gl) => gl.id === goalId) : null;
              if (!g) return null;
              return (
                <div className="flex w-[11.5rem] max-w-[calc(100vw-2rem)] cursor-grabbing select-none items-center gap-2 rounded-2xl border border-brand/30 bg-surface px-3 py-2 shadow-xl ring-1 ring-brand/20">
                  <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand/60" />
                  <span className="truncate text-[13px] font-semibold text-text">{g.title}</span>
                </div>
              );
            })() : null}
          </DragOverlay>

        </DndContext>
      </div>

      {!mobileAddOpen && !mobileSheetOpen && !mobileAction && !sidePanelDate && !amountPrompt && !capBlockedGoal && !activeGoalId && (
        <AddButton label="Add something" aria-haspopup="dialog" onClick={() => setMobileAddOpen(true)} />
      )}
      {mobileAddOpen && isPhone && (
        <MobileAddMenu
          date={calendar.selectedDate}
          onClose={() => setMobileAddOpen(false)}
          onChoose={(action) => {
            setMobileAddOpen(false);
            setScheduleAssignmentId(undefined);
            setInitialTaskTime(undefined);
            if (action === "task") setMobileAction("task");
            else if (action === "my-goal") setMobileSheetOpen(true);
            else router.push("/goals?new=goal");
          }}
        />
      )}
      {mobileAction && (isPhone || scheduleAssignmentId) && (
        <MobileCalendarActionSheet
          mode={mobileAction}
          date={calendar.selectedDate}
          defaultDuration={preferences.timelineDefaultDurationMins}
          storageScope={storageScope}
          offerMinyanim={preferences.gender !== "female"}
          busy={plannerDayAssignments.flatMap(a => a.date === selectedIso && !a.skipped && !a.disabled && a.scheduledTime
            ? [{ id: a.id, time: a.scheduledTime, duration: a.durationMins ?? preferences.timelineDefaultDurationMins }] : [])
            .concat(eventsOn(google.events, selectedIso).timed.map(e => ({ id: e.id, duration: Math.max(1, e.endMins - e.startMins),
              time: `${String(Math.floor(e.startMins / 60)).padStart(2, "0")}:${String(e.startMins % 60).padStart(2, "0")}` })))}
          origin={searchOrigin ?? undefined}
          initialAssignmentId={scheduleAssignmentId}
          initialTaskTime={initialTaskTime}
          options={plannerDayAssignments.filter(a => a.date === selectedIso && !a.skipped && !a.disabled && !a.completed && (mobileAction !== "schedule" || a.id === scheduleAssignmentId)).flatMap(a => {
            const goal = goals.find(g => g.id === a.goalId);
            const prayer = goal && (["shacharit", "mincha", "maariv"] as const).find(p => findPrayerGoal([goal], p));
            const duration = a.durationMins ?? (a.scheduledTime ? preferences.timelineDefaultDurationMins
              : prayer ? prayerMinutes(prayer, selectedIso) : goalMinutes(a.goalId, selectedIso, preferences.timelineDefaultDurationMins));
            return goal ? [{ prayer, id: a.id, title: goal.title, time: a.scheduledTime, duration, location: a.location, canRename: !isPrebuiltGoal(goal.id) && goal.source !== "preset", recurring: !goal.adhoc, canRemove: !goal.lockInDays }] : [];
          })}
          onClose={() => setMobileAction(null)}
          onAdd={(title, time, duration) => {
            addTask(title, selectedIso, time || undefined, duration);
            setMobileAction(null);
            calendar.setDateAndView(calendar.selectedDate, "day");
          }}
          onSchedule={(id, time, duration, title, venue) => {
            const assignment = plannerDayAssignments.find(a => a.id === id && a.date === selectedIso && !a.disabled && !a.skipped && !a.completed);
            const goal = assignment && goals.find(g => g.id === assignment.goalId);
            if (!goal) return "This task is no longer available.";
            const nextTitle = title.trim();
            if (!nextTitle || nextTitle.length > 200) return "Enter a title of 1–200 characters.";
            if (nextTitle !== goal.title && (isPrebuiltGoal(goal.id) || goal.source === "preset")) return "The title of this built-in goal cannot be changed here.";
            const scheduleError = validateSchedule(time, duration);
            if (scheduleError) return scheduleError;
            const location = resolveLocation(preferences);
            const zmanim = location ? computeDayZmanim(calendar.selectedDate, location, preferences.timeFormat) : undefined;
            const placement = getGoalTimePlacementForTime(goal, zmanim ?? undefined, time);
            if (placement.kind === "blocked") return "This time is outside the goal’s allowed window. Choose another time.";
            if (placement.caveat) syncTimeCaveatFollowup(selectedIso, placement.caveat);
            else if (goal.id === MAARIV_GOAL_ID) syncTimeCaveatFollowup(selectedIso, null);
            setScheduledTime(id, time, { duration, venue });
            if (nextTitle !== goal.title) renameGoal(goal.id, nextTitle);
            setFocusAssignmentId(id);
            setMobileAction(null);
            if (calendar.view !== "day") calendar.setDateAndView(calendar.selectedDate, "day");
            return null;
          }}
          timeFormat={preferences.timeFormat}
          onRemove={(id) => { if (plannerDayAssignments.some(a => a.id === id && a.date === selectedIso && !a.completed)) unassign(id); setMobileAction(null); }}
          onUnschedule={(id) => { if (plannerDayAssignments.some(a => a.id === id && a.date === selectedIso && !a.disabled && !a.skipped && !a.completed)) unscheduleAssignment(id); setMobileAction(null); }}
          onBackToAdd={() => { setMobileAction(null); setScheduleAssignmentId(undefined); setMobileAddOpen(true); }}
        />
      )}

      {mobileSheetOpen && isPhone && (
        <MobileGoalSheet
          goals={libraryGoals}
          date={calendar.selectedDate}
          assignments={plannerDayAssignments}
          excludedByGoal={excludedByGoal}
          getPlanDate={(goal) => getLibraryPlanDate(goal, selectedIso)}
          onClose={() => setMobileSheetOpen(false)}
          onPlan={(goalId) => {
            setMobileSheetOpen(false);
            planLibraryGoal(goalId, selectedIso);
          }}
        />
      )}

      {/* Day side panel — opens on single-click in month view */}
      <Drawer
        open={sidePanelDate !== null}
        onClose={() => setSidePanelDate(null)}
        subtitle="Day Overview"
        title={sidePanelDate ? sidePanelDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : ""}
      >
        {sidePanelDate && (
          <DayPanelContent
            preferences={preferences}
            date={sidePanelDate}
            metadata={metadataByDate.get(toIsoDate(sidePanelDate))}
            goals={goals}
            dayAssignments={plannerDayAssignments}
            onToggleAssignment={toggleAssignment}
            onToggleDate={toggleDate}
            goalOrder={goalOrder}
            onReorderGoals={reorderGoals}
            onNavigate={() => {
              calendar.setDateAndView(sidePanelDate, "day");
              setSidePanelDate(null);
            }}
            onRenameGoal={renameGoal}
          />
        )}
      </Drawer>
    </div>
      {logRequest && <CompletionSheet
        title={logRequest.goal.title}
        day={logRequest.day}
        havdalah={logRequest.goal.id === "__pre_havdalah__"}
        duration={logRequest.duration ?? (logRequest.goal.id === "__pre_havdalah__" ? 5 :
          goalMinutes(logRequest.goal.id, logRequest.day, preferences.timelineDefaultDurationMins))}
        onSave={finishLog}
        onClose={() => finishLog()}
      />}
    </PlanOccurrenceContext.Provider>
  );
}

function UpcomingHolidays({ today, preferences, onSelect }: {
  today: Date;
  preferences: CalendarPreferences;
  onSelect: (date: Date) => void;
}) {
  const timestamp = today.getTime();
  const upcoming = useMemo(() => getUpcomingDays(new Date(timestamp), preferences), [timestamp, preferences]);
  if (!upcoming.length) return null;
  return (
    <details className="border-t border-line/60 px-4 text-sm">
      <summary className="min-h-11 cursor-pointer py-3 font-bold text-text">Upcoming holidays</summary>
      <ul className="divide-y divide-line/60">
        {upcoming.map(d => (
          <li key={d.name}>
            <button type="button" onClick={() => onSelect(d.date)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
              <span className="font-semibold text-brand">{d.name}{d.kind === "Fast" ? " · Fast" : ""}</span>
              <span className="shrink-0 text-text-muted">{dayText(d.date)}</span>
            </button>
          </li>
        ))}
      </ul>
      {upcoming.some(d => d.kind === "Yom Tov") && <p className="pb-3 text-xs text-text-muted">Yom Tov begins the evening before.</p>}
    </details>
  );
}
