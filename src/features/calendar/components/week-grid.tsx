"use client";

import { useState, useEffect, useMemo } from "react";
import { useDroppable, useDraggable, useDndMonitor } from "@dnd-kit/core";
import { cn } from "@/lib/cn";
import { Checkbox } from "@/components/ui/checkbox";
import { todayIso } from "@/lib/date";
import { getGoalOriginLabel } from "@/features/goals/components/goal-origin-pill";
import { OccurrenceItem } from "@/features/planner/components/occurrence-item";
import { suggestedAssignmentAmount } from "@/features/calendar/lib/assignment-actions";
import {
  buildGoalOccurrencesForDate,
  sortGoalOccurrences,
  type GoalOccurrence,
} from "@/features/calendar/lib/goal-occurrences";
import type { CalendarWeek, CalendarDay } from "@/features/calendar/types/calendar";
import type { Goal } from "@/features/goals/types/goal";
import { isPrebuiltGoal } from "@/features/goals/lib/prebuilt-goals";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import { EditableGoalTitle, GoalListRow } from "@/features/calendar/components/goal-list-row";
import type { DayZmanim } from "@/features/calendar/lib/zmanim";
import { CalendarMetaPills, buildCalendarMetaPills } from "@/features/planner/components/calendar-meta-pills";
import { CompletionCount } from "@/features/planner/components/completion-status";
import { FutureDateConfirmationModal } from "@/features/planner/components/future-date-confirmation-modal";
import { InlineAddTask, TaskListEmptyState } from "@/features/planner/components/inline-add-task";
import { ReorderGrip } from "@/features/planner/components/reorder-grip";
import { eventsOn, type GoogleEvent } from "@/features/google-calendar/lib/events";
import { GoogleEventBox } from "@/features/google-calendar/components/google-event";
import { getDailyBacklogEntries, type DailyBacklogEntry } from "@/features/goals/lib/daily-backlog";

interface WeekGridProps {
  googleEvents?: GoogleEvent[];
  week: CalendarWeek;
  goals: Goal[];
  onToggleDate: (goalId: string, isoDate: string) => void;
  planMode?: boolean;
  dayAssignments?: DayAssignment[];
  onToggleAssignment?: (id: string) => void;
  onRemoveAssignment?: (assignmentId: string) => void;
  onAddTask?: (title: string, isoDate: string) => void;
  weekStartsOn?: 0 | 1;
  goalOrder?: string[];
  onReorderGoals?: (prevIds: string[], newIds: string[]) => void;
  todayZmanim?: DayZmanim;
  onSelectDate: (date: Date) => void;
  onDoubleClickDate: (date: Date) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  missedBehavior?: "punish" | "forgive";
}

const WEEKDAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

const WEEK_TITLE_PILL_CLASSES = {
  preset: "bg-brand-soft text-brand",
  edited: "bg-amber-100 text-amber-700",
  custom: "bg-surface-muted text-text-muted",
  task: "bg-slate-100 text-slate-600",
} as const;

function WeekGoalTitlePill({
  goal,
  completed,
  draggable = false,
  onRenameGoal,
}: {
  goal: Goal;
  completed: boolean;
  draggable?: boolean;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
}) {
  const origin = getGoalOriginLabel(goal);

  return (
    <EditableGoalTitle
      title={goal.title}
      onRename={isPrebuiltGoal(goal.id) ? undefined : (nextTitle) => onRenameGoal(goal.id, nextTitle)}
      className={cn(
        "!inline-flex !w-auto min-w-0 max-w-full overflow-hidden rounded-full px-2 py-0.5 text-[12px] font-semibold leading-tight transition-colors",
        WEEK_TITLE_PILL_CLASSES[origin.tone],
        draggable && "cursor-grab select-none active:cursor-grabbing",
        completed && "opacity-65 line-through decoration-current/40",
      )}
      inputClassName="text-[12px] font-medium"
    />
  );
}


/** Auto-scheduled weekly goal — draggable to another day unless locked. */
function DraggableWeeklyTaskItem({
  goal,
  isoDate,
  onToggle,
  allIds,
  onReorderGoals,
  onRenameGoal,
}: {
  goal: Goal;
  isoDate: string;
  onToggle: (goalId: string, isoDate: string) => void;
  allIds: string[];
  onReorderGoals: (prev: string[], next: string[]) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
}) {
  const isDone = goal.completedDates?.includes(isoDate) ?? false;
  const locked = goal.lockInDays === true;
  const displayAmount = goal.type === "quantified" ? suggestedAssignmentAmount(goal) : 0;
  const { attributes, listeners, setNodeRef, isDragging, transform } = useDraggable({
    id: `weekly:${goal.id}:${isoDate}`,
    disabled: locked,
  });

  const dragStyle = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 999 }
    : undefined;

  return (
    <GoalListRow
      density="compact"
      align="start"
      rowRef={setNodeRef}
      rootProps={!locked ? { ...listeners, ...attributes } : undefined}
      style={dragStyle}
      className={cn(
        "hover:bg-slate-50",
        isDragging && "opacity-50",
      )}
        leading={(
          <ReorderGrip
            itemId={goal.id}
            itemIds={allIds}
            onReorder={onReorderGoals}
            rowStepPx={28}
            iconWidth={6}
            iconHeight={10}
            className="text-slate-200 hover:text-slate-400"
          />
        )}
        checkbox={
          <Checkbox
            checked={isDone}
            onChange={() => onToggle(goal.id, isoDate)}
            size="sm"
            uncheckedClassName="border-slate-400 hover:border-slate-500"
          />
        }
      content={(
          <div className="flex min-w-0 items-start gap-2">
            <WeekGoalTitlePill
              goal={goal}
              completed={isDone}
              draggable={!locked}
              onRenameGoal={onRenameGoal}
            />
            {displayAmount > 0 ? (
              <span
                className="shrink-0 text-[10px] font-medium tracking-tight text-brand/75"
                title={`${displayAmount} ${goal.targetUnit ?? "units"}`}
              >
                · {displayAmount}
              </span>
            ) : null}
          </div>
        )}
    />
  );
}

function SortableWeekGoalItem({
  item,
  isoDate,
  isToday,
  allIds,
  onToggleDate,
  onToggleAssignment,
  onRemoveAssignment,
  onReorderGoals,
  zmanim,
  onRenameGoal,
  backlogEntriesByGoal,
  missedBehavior,
}: {
  item: GoalOccurrence;
  isoDate: string;
  isToday: boolean;
  allIds: string[];
  onToggleDate: (goalId: string, iso: string) => void;
  onToggleAssignment: (id: string) => void;
  onRemoveAssignment: (id: string) => void;
  onReorderGoals: (prev: string[], next: string[]) => void;
  zmanim?: DayZmanim;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  backlogEntriesByGoal: Map<string, DailyBacklogEntry[]>;
  missedBehavior?: "punish" | "forgive";
}) {
  if (item.source === "auto" && item.autoKind === "weekly") {
    return (
      <DraggableWeeklyTaskItem
        goal={item.goal}
        isoDate={isoDate}
        onToggle={onToggleDate}
        allIds={allIds}
        onReorderGoals={onReorderGoals}
        onRenameGoal={onRenameGoal}
      />
    );
  }

  return (
    <OccurrenceItem
      item={item}
      density="compact"
      isToday={isToday}
      now={new Date()}
      zmanim={zmanim}
      onToggle={
        item.source === "auto"
          ? () => onToggleDate(item.goal.id, item.occurrenceDate)
          : () => onToggleAssignment(item.actionId)
      }
      onRemove={item.source === "assignment" ? () => onRemoveAssignment(item.actionId) : undefined}
      onRenameGoal={onRenameGoal}
      backlogEntries={backlogEntriesByGoal.get(item.goal.id) ?? []}
      onResolveBacklogDate={(goalId, date) => onToggleDate(goalId, date)}
      enableDrag={item.source === "assignment" && !item.goal.lockInDays}
      allIds={allIds}
      onReorderGoals={onReorderGoals}
      missedBehavior={missedBehavior}
    />
  );
}

function DayColumn({
  googleEvents,
  day,
  goals,
  onToggleDate,
  planMode,
  occurrences,
  onToggleAssignment,
  onRemoveAssignment,
  onAddTask,
  onReorderGoals,
  zmanim,
  onDoubleClickDate,
  onRenameGoal,
  backlogEntriesByGoal,
  missedBehavior,
}: {
  googleEvents: GoogleEvent[];
  day: CalendarDay;
  goals: Goal[];
  onToggleDate: (goalId: string, isoDate: string) => void;
  planMode: boolean;
  occurrences: GoalOccurrence[];
  onToggleAssignment: (id: string) => void;
  onRemoveAssignment: (assignmentId: string) => void;
  onAddTask?: (title: string, isoDate: string) => void;
  onReorderGoals?: (prevIds: string[], newIds: string[]) => void;
  zmanim?: DayZmanim;
  onDoubleClickDate: (date: Date) => void;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  backlogEntriesByGoal: Map<string, DailyBacklogEntry[]>;
  missedBehavior?: "punish" | "forgive";
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const [pendingToggle, setPendingToggle] = useState<
    | { type: "date"; goalId: string; date: string }
    | { type: "assignment"; assignmentId: string }
    | null
  >(null);
  const { setNodeRef, isOver } = useDroppable({ id: day.iso });

  useDndMonitor({});

  const meta = day.metadata;
  const isoDate = day.iso;
  const todayIsoStr = todayIso();
  const dayIsFuture = isoDate > todayIsoStr;
  const isToday = isoDate === todayIsoStr;
  const isIdealDropZone = isOver;
  const google = useMemo(() => { const { allDay, timed } = eventsOn(googleEvents, isoDate); return [...allDay, ...timed]; }, [googleEvents, isoDate]);

  function handleToggleDateMaybeConfirm(goalId: string, date: string) {
    const goal = goals.find((g) => g.id === goalId);
    const alreadyDone = goal?.completedDates?.includes(date) ?? false;
    if (dayIsFuture && !alreadyDone) {
      setPendingToggle({ type: "date", goalId, date });
    } else {
      onToggleDate(goalId, date);
    }
  }

  function handleToggleAssignmentMaybeConfirm(assignmentId: string) {
    const item = occurrences.find(
      (occurrence) => occurrence.source === "assignment" && occurrence.actionId === assignmentId,
    );
    if (dayIsFuture && item && !item.completed) {
      setPendingToggle({ type: "assignment", assignmentId });
    } else {
      onToggleAssignment(assignmentId);
    }
  }

  const pendingGoalTitle = pendingToggle
    ? pendingToggle.type === "date"
      ? (goals.find((g) => g.id === pendingToggle.goalId)?.title ?? "this task")
      : (occurrences.find(
        (occurrence) => occurrence.source === "assignment" && occurrence.actionId === pendingToggle.assignmentId,
      )?.goal.title ?? "this task")
    : "";
  const pills = buildCalendarMetaPills(meta, { candleLabel: "Light" });
  const weekdayLabel = WEEKDAY_LABELS[day.date.getDay()];
  const itemIds = [...new Set(occurrences.map((occurrence) => occurrence.goal.id))];
  const totalCount = occurrences.length;
  const completedCount = mounted
    ? occurrences.filter((occurrence) => occurrence.completed).length
    : 0;

  return (
    <div
      ref={setNodeRef}
      onDoubleClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest("button, input, textarea")) return;
        onDoubleClickDate(day.date);
      }}
      className={cn(
        "flex min-w-0 flex-col rounded-xl border transition-all duration-200 xl:min-h-[22rem] xl:rounded-[1.2rem]",
        day.isToday
          ? "border-brand/30 bg-white shadow-[0_2px_14px_rgba(0,0,0,0.07)]"
          : "border-slate-200/70 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.04)]",
        isIdealDropZone && "border-brand/50 bg-brand/[0.03] shadow-[0_0_0_2px_rgba(99,102,241,0.15)]",
      )}
    >
      {/* Header */}
      <div className="border-b border-slate-100 px-3 py-2 md:p-3">
        <button type="button" onClick={() => onDoubleClickDate(day.date)} className="mb-1 flex min-h-11 w-full items-center justify-between text-left text-sm font-semibold text-slate-700 xl:hidden"><span>{day.date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}</span><span className="text-[11px] normal-case tracking-normal text-brand">Open day →</span></button>
        <p className="mb-2 hidden text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 xl:block">
          {weekdayLabel}
        </p>
        <div className="flex flex-wrap items-start justify-between gap-2 xl:flex-nowrap xl:gap-1">
          <div className="flex flex-col gap-1">
            <div
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-full text-[1.5rem] font-black leading-none tracking-tight xl:flex",
                day.isToday ? "bg-brand text-white" : "text-slate-900",
              )}
            >
              {day.dayNumber}
            </div>
            {meta?.hebrewDateLabel && (
              <p className="whitespace-nowrap text-[9.5px] font-medium leading-none text-slate-500">
                {meta.hebrewDateLabel}
              </p>
            )}
          </div>
          <CalendarMetaPills pills={pills} density="compact" orientation="vertical" align="end" className="pt-[1px]" />
        </div>
        {/* Holiday details — show every observance */}
        <div className="mt-0.5 xl:mt-1.5">
          {meta?.holidays?.[0] ? (
            <p className="break-words text-xs font-semibold leading-tight calendar-festival-label xl:text-[10px]">
              {[...new Set([...meta.holidays,meta.parsha].filter(Boolean))].join(" · ")}
            </p>
          ) : meta?.parsha ? (
            <p className="break-words text-xs font-medium leading-tight text-brand/85 xl:truncate xl:text-[10px] xl:leading-none">
              {meta.parsha}
            </p>
          ) : null}
        </div>
      </div>

      {google.length > 0 && (
        <ul aria-label="Google Calendar" className="flex flex-col gap-1 px-2 pt-2">
          {google.map(e => (
            <li key={e.id}><GoogleEventBox event={e} className="min-h-7 items-center px-1.5 py-1">
              {"startMins" in e && <span className="shrink-0 text-[10px] tabular-nums text-text-muted">{new Date(e.start).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>}
            </GoogleEventBox></li>
          ))}
        </ul>
      )}
      {/* Task list — this is the drop zone */}
      <div className="flex flex-1 flex-col gap-0.5 px-2 py-1 xl:gap-px xl:p-2">
        {occurrences.map((item) => (
          <SortableWeekGoalItem
            key={item.id}
            item={item}
            isoDate={isoDate}
            allIds={itemIds}
            onToggleDate={handleToggleDateMaybeConfirm}
            onToggleAssignment={handleToggleAssignmentMaybeConfirm}
            onRemoveAssignment={onRemoveAssignment}
            onReorderGoals={onReorderGoals ?? (() => {})}
            isToday={isToday}
            zmanim={zmanim}
            onRenameGoal={onRenameGoal}
            backlogEntriesByGoal={backlogEntriesByGoal}
            missedBehavior={missedBehavior}
          />
        ))}

        <InlineAddTask
          onAddTask={onAddTask ? (title) => onAddTask(title, isoDate) : undefined}
          density="compact"
        />

        {planMode && totalCount === 0 && (
          <TaskListEmptyState
            message="Drop here"
            variant="dropzone"
            active={isIdealDropZone}
          />
        )}

        {!planMode && totalCount === 0 && (
          <TaskListEmptyState message="No tasks" className="px-1.5 pt-0.5 text-[11px] text-slate-400/70" />
        )}
      </div>

      {/* Footer */}
      {totalCount > 0 && (
        <div className="border-t border-slate-100 px-3 py-2">
          <CompletionCount completedCount={completedCount} totalCount={totalCount} density="compact" />
        </div>
      )}

      {/* Future-date confirmation dialog */}
      {pendingToggle && (
        <FutureDateConfirmationModal
          goalTitle={pendingGoalTitle}
          onCancel={() => setPendingToggle(null)}
          onConfirm={() => {
            if (pendingToggle.type === "date") {
              onToggleDate(pendingToggle.goalId, pendingToggle.date);
            } else {
              onToggleAssignment(pendingToggle.assignmentId);
            }
            setPendingToggle(null);
          }}
        />
      )}
    </div>
  );
}

const NO_EVENTS: GoogleEvent[] = [];

export function WeekGrid({
  googleEvents = NO_EVENTS,
  week,
  goals,
  onToggleDate,
  planMode = false,
  dayAssignments = [],
  onToggleAssignment,
  onRemoveAssignment,
  onAddTask,
  goalOrder = [],
  onReorderGoals,
  todayZmanim,
  onSelectDate,
  onDoubleClickDate,
  onRenameGoal,
  missedBehavior,
}: WeekGridProps) {
  const backlogToday = todayIso();
  const [showFullWeek, setShowFullWeek] = useState(false);
  const activeIso = (week.days.find(day => day.isSelected) ?? week.days.find(day => day.isToday) ?? week.days[0])?.iso;
  const showAll = showFullWeek || planMode;
  const backlogEntriesByGoal = useMemo(
    () => new Map(goals.map((goal) => [goal.id, getDailyBacklogEntries(goal, new Date())])),
    [goals, backlogToday],
  );

  return (
    <div className="min-w-0">
      <div className="mb-2 rounded-xl border border-line bg-white p-1.5 md:hidden">
        <div className="grid grid-cols-7 gap-0.5" aria-label="Select a day">
          {week.days.map(day => <button key={day.iso} type="button" onClick={() => { onSelectDate(day.date); setShowFullWeek(false); }} aria-pressed={activeIso === day.iso} aria-label={day.date.toLocaleDateString("en-US", { dateStyle: "full" }) + (day.metadata?.progress?.total ? `, ${day.metadata.progress.completed} of ${day.metadata.progress.total} done` : "")} className={cn("flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium", activeIso === day.iso ? "bg-brand text-white" : day.isToday ? "bg-brand-soft text-brand" : "text-text-muted")}>
            <span>{day.date.toLocaleDateString("en-US", { weekday: "short" })}</span><span className="text-base font-bold">{day.dayNumber}</span><span aria-hidden="true" className={cn("h-1 w-7 overflow-hidden rounded-full",activeIso===day.iso?"calendar-progress-active-track":"calendar-progress-track")}><span className={cn("block h-full rounded-full",activeIso===day.iso?"calendar-progress-active-fill":"calendar-progress-done")} style={{width: (day.metadata?.progress?.total ? Math.min(100,100*day.metadata.progress.completed/day.metadata.progress.total):0)+"%"}}/></span>
          </button>)}
        </div>
        {!planMode && <button type="button" onClick={() => setShowFullWeek(value => !value)} aria-expanded={showFullWeek} className="flex min-h-11 w-full items-center justify-center rounded-lg text-sm font-semibold text-brand">{showFullWeek ? "Show selected day" : "See entire week"}</button>}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 xl:gap-1.5">
        {week.days.map((day) => {
          const occurrences = sortGoalOccurrences(
            buildGoalOccurrencesForDate({
              date: day.date,
              goals,
              dayAssignments,
            }),
            goalOrder,
          );

          return (
            <div key={day.iso} className={cn("min-w-0 md:contents", !showAll && activeIso !== day.iso && "hidden")}>
            <DayColumn
              googleEvents={googleEvents}
              day={day}
              goals={goals}
              onToggleDate={onToggleDate}
              planMode={planMode}
              occurrences={occurrences}
              onToggleAssignment={onToggleAssignment ?? (() => {})}
              onRemoveAssignment={onRemoveAssignment ?? (() => {})}
              onAddTask={onAddTask}
              onReorderGoals={onReorderGoals}
              zmanim={day.iso === todayIso() ? todayZmanim : undefined}
              onDoubleClickDate={onDoubleClickDate}
              onRenameGoal={onRenameGoal}
              backlogEntriesByGoal={backlogEntriesByGoal}
              missedBehavior={missedBehavior}
            />
            </div>
          );
        })}
      </div>
    </div>
  );
}
