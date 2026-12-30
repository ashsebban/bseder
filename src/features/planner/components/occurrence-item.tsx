"use client";

import { FAST_GOAL_ID } from "@/features/goals/lib/goal-applicability";
import { fastName } from "@/features/goals/lib/fast-days";
import { createContext, useContext, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Clock, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { GoalListRow, EditableGoalTitle } from "@/features/calendar/components/goal-list-row";
import { Checkbox } from "@/components/ui/checkbox";
import { ReorderGrip } from "@/features/planner/components/reorder-grip";
import { Reading } from "@/features/goals/components/daily-learning";
import { DailyBacklogBadge } from "@/features/planner/components/daily-backlog-badge";
import {
  getGoalItemStatus,
  goalStatusRowClass,
  goalStatusTitleClass,
  goalStatusSubtitleClass,
  goalStatusCheckboxClass,
  GoalStatusPill,
} from "@/features/goals/components/goal-item-status";
import { getGoalTimeStateForNow, computeGoalCountdown } from "@/features/calendar/lib/goal-time-window";
import { todayIso } from "@/lib/date";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { isPrebuiltGoal } from "@/features/goals/lib/prebuilt-goals";
import type { GoalOccurrence } from "@/features/calendar/lib/goal-occurrences";
import type { DayZmanim } from "@/features/calendar/lib/zmanim";
import type { DailyBacklogEntry } from "@/features/goals/lib/daily-backlog";

export const PlanOccurrenceContext = createContext<((date: string, assignmentId: string) => void) | null>(null);

export type OccurrenceItemProps = {
  item: GoalOccurrence;
  density?: "compact" | "comfortable";
  isToday: boolean;
  now: Date;
  zmanim?: DayZmanim;
  timeFormat?: "12h" | "24h";
  onToggle: () => void;
  onRemove?: () => void;
  onRenameGoal?: (goalId: string, nextTitle: string) => void;
  backlogEntries?: DailyBacklogEntry[];
  onResolveBacklogDate?: (goalId: string, isoDate: string) => void;
  /** Enable drag-to-timeline for assignment-backed items. Default false. */
  enableDrag?: boolean;
  /** Goal IDs for the vertical reorder grip. Omit to hide the grip. */
  allIds?: string[];
  onReorderGoals?: (prevIds: string[], nextIds: string[]) => void;
  /** Whether to show "Missed" for past-day incomplete items. Adhoc tasks always forgive. Default "punish". */
  missedBehavior?: "punish" | "forgive";
};

/**
 * Single unified row component for all goal/task occurrence types.
 *
 * Status drives every color decision through the shared GoalItemStatus system:
 *   completed   → green row + strikethrough title
 *   missed      → red tint + "Missed" pill
 *   due-soon    → amber tint + "Due soon" pill
 *   not-yet     → dimmed + "Not yet" pill
 *   backlog     → blue tint + "Owed" pill
 *   available   → neutral (default)
 *
 * Metadata shown consistently across all item types:
 *   subtitle line  = programLabel · cadenceHint · amountLabel · timeStateLabel
 *   trailing       = status pill (priority) OR scheduled-time chip
 */
export function OccurrenceItem({
  item,
  density = "comfortable",
  isToday,
  now,
  zmanim,
  timeFormat = "12h",
  onToggle,
  onRemove,
  onRenameGoal,
  backlogEntries = [],
  onResolveBacklogDate,
  enableDrag = false,
  allIds,
  onReorderGoals,
  missedBehavior = "punish",
}: OccurrenceItemProps) {
  const [isSortDragging, setIsSortDragging] = useState(false);
  const isFast = item.goal.id === FAST_GOAL_ID;
  const name = isFast && fastName(new Date(item.date + "T12:00:00"));
  const goal = name ? { ...item.goal, title: "Fast · " + name } : item.goal;
  const plan = useContext(PlanOccurrenceContext);
  const target = item.assignment;
  const canPlan = !isFast && plan && target && !item.collapsed && !target.disabled && !item.completed && item.date >= todayIso();

  // ── Drag-to-timeline DnD ──────────────────────────────────────────────────
  // useDraggable must be called unconditionally (React hook rules).
  // For non-draggable items the hook runs with disabled=true.
  const dragId = item.source === "assignment"
    ? (item.collapsed ? item.actionId : `assignment:${item.assignment.id}`)
    : `daily:${goal.id}`;
  // lockInDays = "can't be moved to another day" — that restriction is enforced in handleDragEnd
  // for cross-day drops. Same-day timeline assignment (checklist → timeline) should work for
  // locked goals too. Callers that don't want cross-day drag pass enableDrag=false.
  const draggable = !isFast && enableDrag && !item.assignment?.loggedDate
    && (item.source === "auto" || item.assignment.disabled !== true);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    disabled: !draggable,
  });
  const activeDrag = isDragging || isSortDragging;

  // ── Status: single source of truth for all visual treatment ──────────────
  // Adhoc tasks (quick todos) are always forgiven — they're not obligations.
  const isPast = !isToday && item.occurrenceDate < todayIso() && missedBehavior !== "forgive" && !goal.adhoc;

  // An unknown time is not evidence of a missed deadline.
  const recorded = item.assignment;
  const knownTime = recorded?.scheduledTime ?? recorded?.completedAt;
  const completedAfterWindow = recorded?.completedAfterWindow ?? Boolean(
    item.completed && goal.expiresAt && isToday && knownTime && zmanim &&
    getGoalTimeStateForNow(goal, zmanim, true, new Date(item.date + "T" + knownTime + ":00")) === "expired"
  );

  const timeState = getGoalTimeStateForNow(goal, zmanim, isToday, now);
  const countdown = isToday ? computeGoalCountdown(goal, zmanim, now, item.completed) : null;
  const status = getGoalItemStatus({
    completed: item.completed,
    completedAfterWindow,
    timeState,
    countdownUrgent: countdown?.urgent,
    isPast,
  });

  // ── Subtitle: unified metadata line ──────────────────────────────────────
  // comfortable density shows cadence context; compact keeps it tight.
  const cadenceHint = density === "comfortable" ? (() => {
    if (goal.cadence === "one-time" && goal.adhoc) return "Task";
    const base = goal.cadence.charAt(0).toUpperCase() + goal.cadence.slice(1);
    const days = goal.activeDays;
    if (goal.cadence === "daily" && days && days.length > 0 && days.length < 7) {
      return `${base} · ${days[0]}–${days[days.length - 1]}`;
    }
    return base;
  })() : null;
  const amountLabel = goal.type === "quantified" && item.displayAmount > 0
    ? `${item.displayAmount}${goal.targetUnit ? ` ${goal.targetUnit}` : ""}`
    : null;
  const locationLabel = item.source === "assignment" ? item.assignment.location : null;
  // Only show countdown text when it adds time-specific info ("starts in X", "ends in X").
  // "expired" / "not yet" / "done before deadline" are already communicated by the status pill.
  const stateLabel = countdown?.label?.includes(" in ") ? countdown.label : null;
  const logged = recorded?.loggedDate;
  const completionLabel = logged ? [
    logged !== item.date ? "Done " + new Date(logged+"T12:00:00").toLocaleDateString("en-US", {weekday:"short",month:"short",day:"numeric"}) : null,
    recorded?.completedAt ? "Finished " + formatClockTime(recorded.completedAt, timeFormat) : null,
    recorded?.durationMins ? recorded.durationMins + " min" : null,
  ].filter(Boolean).join(" · ") : null;
  const showReading = goal.programKey && goal.programKey !== "omer" && density !== "compact";
  const subtitle = [completionLabel, locationLabel, !showReading && item.programLabel, cadenceHint, amountLabel, stateLabel]
    .filter(Boolean)
    .join(" · ");

  // ── Trailing: status pill takes priority, time chip is secondary ──────────
  const timeLabel = !logged && item.source === "assignment"
    ? (formatClockTime(item.assignment.scheduledTime ?? item.assignment.completedAt, timeFormat) ?? null)
    : null;

  return (
    <GoalListRow
      density={density}
      align="start"
      rowRef={setNodeRef}
      rootProps={draggable ? { ...listeners, ...attributes } : undefined}
      className={cn(
        "checklist-item select-none touch-pan-y md:touch-none",
        activeDrag ? "checklist-dragging" : `checklist-${status}`,
        density === "comfortable" && "checklist-roomy",
        (enableDrag || (allIds && onReorderGoals)) && "cursor-grab active:cursor-grabbing",
        activeDrag
          ? "opacity-40 bg-brand/[0.05] shadow-sm ring-1 ring-brand/15"
          : goalStatusRowClass(status),
      )}
      leading={allIds && onReorderGoals ? (
        <ReorderGrip
          itemId={goal.id}
          itemIds={allIds}
          onReorder={onReorderGoals}
          rowStepPx={density === "compact" ? 28 : 40}
          iconWidth={density === "compact" ? 6 : 8}
          iconHeight={density === "compact" ? 10 : 12}
          onDragStart={() => setIsSortDragging(true)}
          onDragEnd={() => setIsSortDragging(false)}
          className={cn(
            "checklist-grip",
            density === "compact"
              ? "text-text-subtle hover:text-text-muted"
              : "text-text-subtle md:mt-[3px] group-hover:text-text-muted",
            activeDrag && "text-brand",
          )}
        />
      ) : undefined}
      checkbox={(
        <Checkbox
          className="checklist-check"
          checked={item.completed}
          aria-label={(item.completed ? "Mark incomplete: " : "Mark complete: ") + goal.title}
          onChange={onToggle}
          disabled={(isFast && item.date > todayIso()) || (item.source === "assignment" && item.assignment.disabled === true)}
          size={density === "compact" ? "sm" : "md"}
          uncheckedClassName={cn(
            density === "compact"
              ? "border-line-strong hover:border-line-strong"
              : "hover:border-line-strong",
            goalStatusCheckboxClass(status, item.completed),
          )}
        />
      )}
      content={(
        <div className="min-w-0">
          <div className="flex min-w-0 items-start gap-2">
            {canPlan ? (
              <button type="button" aria-label={`Plan ${goal.title}`} aria-haspopup="dialog"
                onClick={() => plan(item.date, target.id)}
                className={cn("flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm font-semibold leading-tight hover:text-brand", density === "compact" && "xl:text-[12px]", goalStatusTitleClass(status))}>
                <span className="checklist-name truncate">{goal.title}</span>
                <Clock className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
              </button>
            ) : <EditableGoalTitle
              title={goal.title}
              onRename={onRenameGoal && !isPrebuiltGoal(goal.id)
                ? (next) => onRenameGoal(goal.id, next)
                : undefined}
              className={cn(
                "font-semibold leading-tight transition-colors",
                density === "compact" ? "text-sm xl:text-[12px]" : "text-sm md:text-[13px]",
                goalStatusTitleClass(status),
              )}
              inputClassName={cn(
                "font-semibold",
                density === "compact" ? "text-sm xl:text-[12px]" : "text-sm md:text-[13px]",
              )}
            />}
            {backlogEntries.length > 0 && density !== "compact" && (
              <DailyBacklogBadge
                goalTitle={goal.title}
                entries={backlogEntries}
                onResolveDate={
                  onResolveBacklogDate ? (d) => onResolveBacklogDate(goal.id, d) : undefined
                }
                compact
              />
            )}
          </div>
          {showReading && <Reading program={goal.programKey} date={new Date(item.occurrenceDate + "T12:00:00")} />}
          {subtitle ? (
            <p className={cn(
              "checklist-meta mt-0.5 break-words leading-tight md:truncate",
              density === "compact" ? "text-[11px] leading-tight" : "text-[11px]",
              goalStatusSubtitleClass(status),
            )}>
              {subtitle}
            </p>
          ) : null}
        </div>
      )}
      trailing={(
        <div className="flex shrink-0 items-center gap-1">
          {status !== "available" && status !== "completed" ? (
            // In a narrow week column the label would push out the name; the red row already shows it.
            <GoalStatusPill className={cn("checklist-badge", density === "compact" && status === "missed" && "xl:sr-only")} status={status} />
          ) : timeLabel ? (
            <span className={cn("checklist-slot shrink-0 rounded-full border border-info/15 bg-info/[0.08] px-2 py-[2px] text-[11px] font-semibold text-info", density === "compact" && "md:hidden")}>
              {timeLabel}
            </span>
          ) : null}
          {/* Always rendered to keep trailing width uniform across all items in a list */}
          <button
            type="button"
            aria-label={"Remove " + goal.title}
            onClick={(e) => { if (onRemove && !goal.lockInDays) { e.stopPropagation(); onRemove(); } }}
            onPointerDown={(e) => e.stopPropagation()}
            className={cn(
              "flex h-9 w-7 items-center justify-center rounded-full p-0.5 transition md:h-auto md:w-auto",
              onRemove && !goal.lockInDays
                ? "text-text-muted opacity-100 hover:text-destructive md:text-text-subtle md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"
                : "hidden pointer-events-none md:invisible md:flex",
            )}
          >
            <X className={cn(density === "compact" ? "h-2.5 w-2.5" : "h-3 w-3")} strokeWidth={2.5} />
          </button>
        </div>
      )}
    />
  );
}
