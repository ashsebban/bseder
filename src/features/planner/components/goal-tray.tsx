"use client";

import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/cn";
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, toIsoDate } from "@/lib/date";
import { DailyBacklogBadge } from "@/features/planner/components/daily-backlog-badge";
import { EditableGoalTitle, GoalRowGripIcon } from "@/features/calendar/components/goal-list-row";
import type { Goal, GoalCadence } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import { computePeriodKey } from "@/features/planner/lib/period-key";
import { computeRollupProgress, computeCrossperiodProgress, computeDailyQuantifiedUnitsRollup } from "@/features/goals/lib/goal-progress";
import { isPrebuiltGoal } from "@/features/goals/lib/prebuilt-goals";
import { SegmentedProgressBar } from "@/features/planner/components/segmented-progress-bar";
import { getDailyBacklogEntries } from "@/features/goals/lib/daily-backlog";
import { getGoalProgramLabel } from "@/features/goals/lib/goal-programs";
import { DAY_KEYS } from "@/features/goals/lib/goal-applicability";
import { getAssignmentOccurrenceDate } from "@/features/calendar/lib/goal-day";
type TrayView = "week" | "month";

function isGoalVisibleInCalendarMenu(goal: Goal, selectedIso: string, todayIsoStr = toIsoDate(new Date())): boolean {
  if (goal.adhoc || goal.status === "paused" || goal.status === "done") return false;
  if (!goal.endDate) return true;
  if (goal.startDate && todayIsoStr < goal.startDate) return false;
  if (todayIsoStr > goal.endDate) return false;
  if (goal.startDate && selectedIso < goal.startDate) return false;
  if (selectedIso > goal.endDate) return false;
  return true;
}


function computeGoalStatusLabel({
  plannedCount,
  completedCount,
  missedCount,
  target,
  unit,
}: {
  plannedCount: number;
  completedCount: number;
  missedCount: number;
  target: number;
  unit: string;
}): string {
  const hasTarget = target > 0;
  const targetLabel = hasTarget ? target : "?";

  if (hasTarget && completedCount >= target) {
    return `${completedCount}/${target}${unit} · all done`;
  }
  if (missedCount > 0 && completedCount === 0) {
    return `${missedCount} missed · 0/${targetLabel}${unit}`;
  }
  if (missedCount > 0) {
    return `${completedCount} done · ${missedCount} missed`;
  }
  if (completedCount > 0) {
    return plannedCount >= target
      ? `${completedCount}/${target}${unit}`
      : `${completedCount} done · ${plannedCount}/${targetLabel}${unit}`;
  }
  if (plannedCount > 0) {
    const suffix = hasTarget && plannedCount > target ? ` · +${plannedCount - target} ahead` : "";
    return `${plannedCount}/${targetLabel}${unit} planned${suffix}`;
  }
  if (hasTarget) {
    return `0/${target}${unit}`;
  }
  return "";
}

/** Returns only the assignments that belong to the goal's current period.
 *  Prefers periodKey-based filtering (accurate after moves) with date-range fallback for legacy data. */
function getAssignmentsForPeriod(
  assignments: DayAssignment[],
  goalId: string,
  cadence: GoalCadence,
  selectedDate: Date,
  weekStartsOn: 0 | 1 = 0,
): DayAssignment[] {
  const relevant = assignments.filter((a) => a.goalId === goalId);
  const periodKey = computePeriodKey(cadence, selectedDate);
  const isInSelectedDateRange = (assignment: DayAssignment): boolean => {
    const occurrenceDate = getAssignmentOccurrenceDate(assignment);
    switch (cadence) {
      case "weekly": {
        const start = toIsoDate(startOfWeek(selectedDate, weekStartsOn));
        const end = toIsoDate(endOfWeek(selectedDate, weekStartsOn));
        return occurrenceDate >= start && occurrenceDate <= end;
      }
      case "monthly": {
        const start = toIsoDate(startOfMonth(selectedDate));
        const end = toIsoDate(endOfMonth(selectedDate));
        return occurrenceDate >= start && occurrenceDate <= end;
      }
      case "yearly": {
        const year = selectedDate.getFullYear().toString();
        return occurrenceDate.startsWith(`${year}-`);
      }
      default:
        return true;
    }
  };

  if (periodKey && relevant.some((a) => a.periodKey !== undefined)) {
    return relevant.filter(
      (a) => a.periodKey === periodKey || (a.periodKey === undefined && isInSelectedDateRange(a)),
    );
  }

  return relevant.filter(isInSelectedDateRange);
}

export function computeGoalCountsForPill(
  goal: Goal,
  dayAssignments: DayAssignment[],
  selectedDate: Date,
  view: TrayView,
  weekStartsOn: 0 | 1 = 0,
): {
  planned: number;
  completed: number;
  missed: number;
  overrideTarget?: number;
  overrideUnit?: string;
  dailyBacklogCount?: number;
} {
  const cadence = goal.cadence;

  if (cadence === "daily") {
    const today = new Date();
    let periodStart: Date;
    let periodEnd: Date;
    if (view === "month") {
      periodStart = startOfMonth(selectedDate);
      periodEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1);
    } else {
      periodStart = startOfWeek(selectedDate, weekStartsOn);
      periodEnd = new Date(periodStart);
      periodEnd.setDate(periodStart.getDate() + 7);
    }
    const rollup = computeRollupProgress(goal, periodStart, periodEnd, today, dayAssignments);
    if (goal.type === "quantified" && goal.target) {
      const units = computeDailyQuantifiedUnitsRollup(goal, periodStart, periodEnd, today, dayAssignments);
      return {
        planned: units.total, completed: units.done, missed: units.missed,
        overrideTarget: units.total,
        overrideUnit: goal.targetUnit ? ` ${goal.targetUnit}` : "",
        dailyBacklogCount: getDailyBacklogEntries(goal, today).length,
      };
    }
    return {
      planned: rollup.total, completed: rollup.done, missed: rollup.missed,
      overrideTarget: rollup.total, overrideUnit: " days",
      dailyBacklogCount: getDailyBacklogEntries(goal, today).length,
    };
  }

  if (cadence === "weekly" && view === "month") {
    const result = computeCrossperiodProgress(goal, "monthly", new Date(), dayAssignments, selectedDate);
    return { planned: result.total, completed: result.done, missed: 0, overrideTarget: result.total };
  }

  const isAutoScheduled = cadence === "weekly" && goal.activeDays && goal.activeDays.length > 0;
  if (isAutoScheduled) {
    const perDayTarget = goal.type === "quantified" && goal.target && goal.activeDays!.length
      ? Math.ceil(goal.target / goal.activeDays!.length) : 1;
    const assigned = getAssignmentsForPeriod(dayAssignments, goal.id, cadence, selectedDate, weekStartsOn);
    const nonSkipped = assigned.filter((a) => !a.skipped);
    const replacedPreferredDays = new Set(assigned.filter((a) => a.replacedAutoDate).map((a) => a.replacedAutoDate!));
    const manualPlanned = nonSkipped.reduce((s, a) => s + (a.targetAmount ?? 1), 0);
    const manualCompleted = nonSkipped.filter((a) => a.completed).reduce((s, a) => s + (a.targetAmount ?? 1), 0);
    const weekStart = startOfWeek(selectedDate, weekStartsOn);
    let autoPlanned = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const iso = toIsoDate(d);
      const dayKey = DAY_KEYS[d.getDay()];
      if (goal.activeDays!.includes(dayKey) && (!goal.startDate || iso >= goal.startDate) &&
          !replacedPreferredDays.has(iso) && !assigned.some((a) => a.date === iso)) {
        autoPlanned += perDayTarget;
      }
    }
    const manualDates = new Set(nonSkipped.map((a) => getAssignmentOccurrenceDate(a)));
    const weekStartIso = toIsoDate(startOfWeek(selectedDate, weekStartsOn));
    const weekEndIso = toIsoDate(endOfWeek(selectedDate, weekStartsOn));
    const autoCompleted = (goal.completedDates ?? []).filter((d) => {
      if (d < weekStartIso || d > weekEndIso) return false;
      const dayObj = new Date(d + "T00:00:00");
      const dayKey = DAY_KEYS[dayObj.getDay()];
      return goal.activeDays!.includes(dayKey) && (!goal.startDate || d >= goal.startDate) &&
        !replacedPreferredDays.has(d) && !manualDates.has(d);
    }).length * perDayTarget;
    return { planned: manualPlanned + autoPlanned, completed: manualCompleted + autoCompleted, missed: 0 };
  }

  const assigned = getAssignmentsForPeriod(dayAssignments, goal.id, cadence, selectedDate, weekStartsOn);
  return {
    planned: assigned.reduce((s, a) => s + (a.targetAmount ?? 1), 0),
    completed: assigned.filter((a) => a.completed).reduce((s, a) => s + (a.targetAmount ?? 1), 0),
    missed: 0,
  };
}

export function GoalPill({
  goal,
  plannedCount,
  completedCount,
  missedCount = 0,
  periodLabel,
  draggable = true,
  overrideTarget,
  overrideUnit,
  parentTitle,
  onRenameGoal,
  programLabel,
  dailyBacklogCount = 0,
  onResolveBacklogDate,
}: {
  goal: Goal;
  plannedCount: number;
  completedCount: number;
  missedCount?: number;
  periodLabel?: string;
  draggable?: boolean;
  overrideTarget?: number;
  overrideUnit?: string;
  parentTitle?: string;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  programLabel?: string | null;
  dailyBacklogCount?: number;
  onResolveBacklogDate?: (isoDate: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: goal.id,
    disabled: !draggable,
  });

  const effectiveTarget = overrideTarget ?? (goal.target ?? (goal.type === "binary" ? 1 : 0));
  const hasTarget = effectiveTarget > 0;
  const target = effectiveTarget;
  const unit = overrideUnit ?? (goal.targetUnit ? ` ${goal.targetUnit}` : "");

  const allDone = hasTarget && completedCount >= target;

  const completedPct = hasTarget ? Math.min(100, (completedCount / target) * 100) : 0;
  const missedPct = hasTarget ? Math.min(100 - completedPct, (missedCount / target) * 100) : 0;
  const pendingPct = hasTarget
    ? Math.min(100 - completedPct - missedPct, (Math.max(0, plannedCount - completedCount - missedCount) / target) * 100)
    : plannedCount > 0 ? 100 : 0;

  const line2 = computeGoalStatusLabel({ plannedCount, completedCount, missedCount, target, unit });

  const stripeClass = allDone
    ? "bg-success"
    : missedCount > 0
    ? "bg-penalty"
    : completedCount > 0
    ? "bg-progress"
    : plannedCount > 0
    ? "bg-planned"
    : "bg-surfaceMuted";

  return (
    <div
      ref={draggable ? setNodeRef : undefined}
      {...(draggable ? listeners : {})}
      {...(draggable ? attributes : {})}
      className={cn(
        "group flex select-none touch-none overflow-hidden rounded-lg border border-line bg-surface transition-shadow",
        draggable
          ? "cursor-grab active:cursor-grabbing hover:shadow-md hover:border-brand/30"
          : "cursor-default",
        isDragging ? "opacity-60 ring-1 ring-brand/20" : "shadow-sm",
      )}
    >
      <div className={cn("w-1 shrink-0 transition-colors duration-300", stripeClass)} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-2.5 pt-1.5 pb-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <EditableGoalTitle
            title={goal.title}
            onRename={isPrebuiltGoal(goal.id) ? undefined : (nextTitle) => onRenameGoal(goal.id, nextTitle)}
            className="truncate text-[12px] font-semibold leading-snug text-text"
            inputClassName="text-[12px] font-semibold"
            suffix={periodLabel ? (
              <span className="ml-1 font-normal text-text-muted">({periodLabel})</span>
            ) : undefined}
          />
          {dailyBacklogCount > 0 ? (
            <DailyBacklogBadge
              goalTitle={goal.title}
              entries={getDailyBacklogEntries(goal, new Date())}
              onResolveDate={onResolveBacklogDate}
              compact
            />
          ) : null}
        </div>
        <p className="truncate text-[11px] font-medium leading-tight text-text-muted">
          {parentTitle && (
            <span className="mr-1 text-brand/60">↑ {parentTitle} ·</span>
          )}
          {[programLabel, line2].filter(Boolean).join(" · ") || "\u00A0"}
        </p>
        <SegmentedProgressBar
          className="mt-0.5"
          heightClassName="h-[5px]"
          segments={[
            { key: "done", widthPct: completedPct, className: allDone ? "bg-success" : "bg-progress" },
            { key: "missed", widthPct: missedPct, className: "bg-penalty" },
            { key: "pending", widthPct: pendingPct, className: "bg-planned" },
          ]}
        />
      </div>
      {draggable && (
        <div className="flex shrink-0 items-center px-1.5 text-text-subtle group-hover:text-text-muted transition-colors">
          <GoalRowGripIcon />
        </div>
      )}
    </div>
  );
}

// ── Side-drawer goal tray ─────────────────────────────────────────────────────

const DRAWER_FILTERS = [
  { id: "all",      label: "All" },
  { id: "daily",    label: "Daily" },
  { id: "weekly",   label: "Weekly" },
  { id: "monthly",  label: "Monthly" },
  { id: "yearly",   label: "Yearly" },
  { id: "seasonal", label: "Seasonal" },
  { id: "projects", label: "Projects" },
] as const;

type DrawerFilter = typeof DRAWER_FILTERS[number]["id"];

const CADENCE_SECTIONS: { cadence: GoalCadence; label: string }[] = [
  { cadence: "daily",    label: "Daily" },
  { cadence: "weekly",   label: "Weekly" },
  { cadence: "monthly",  label: "Monthly" },
  { cadence: "yearly",   label: "Yearly" },
  { cadence: "one-time", label: "Projects" },
];

export function DrawerGoalTray({
  goals,
  dayAssignments,
  selectedDate,
  view,
  weekStartsOn = 0,
  onRenameGoal,
  onToggleDate,
}: {
  goals: Goal[];
  dayAssignments: DayAssignment[];
  selectedDate: Date;
  view: TrayView;
  weekStartsOn?: 0 | 1;
  onRenameGoal: (goalId: string, nextTitle: string) => void;
  onToggleDate?: (goalId: string, isoDate: string) => void;
}) {
  const [activeFilter, setActiveFilter] = useState<DrawerFilter>("all");
  const selectedIso = toIsoDate(selectedDate);

  const activeGoals = goals.filter((g) => isGoalVisibleInCalendarMenu(g, selectedIso));

  const counts: Record<DrawerFilter, number> = {
    all:      activeGoals.length,
    daily:    activeGoals.filter((g) => g.cadence === "daily").length,
    weekly:   activeGoals.filter((g) => g.cadence === "weekly").length,
    monthly:  activeGoals.filter((g) => g.cadence === "monthly").length,
    yearly:   activeGoals.filter((g) => g.cadence === "yearly").length,
    seasonal: activeGoals.filter((g) => !!g.endDate).length,
    projects: activeGoals.filter((g) => g.cadence === "one-time").length,
  };

  const filteredGoals = (() => {
    switch (activeFilter) {
      case "daily":    return activeGoals.filter((g) => g.cadence === "daily");
      case "weekly":   return activeGoals.filter((g) => g.cadence === "weekly");
      case "monthly":  return activeGoals.filter((g) => g.cadence === "monthly");
      case "yearly":   return activeGoals.filter((g) => g.cadence === "yearly");
      case "seasonal": return activeGoals.filter((g) => !!g.endDate);
      case "projects": return activeGoals.filter((g) => g.cadence === "one-time");
      default:         return activeGoals;
    }
  })();

  const currentIndex = DRAWER_FILTERS.findIndex((f) => f.id === activeFilter);
  const nextFilter = DRAWER_FILTERS[(currentIndex + 1) % DRAWER_FILTERS.length];

  function renderPill(g: Goal) {
    const c = computeGoalCountsForPill(g, dayAssignments, selectedDate, view, weekStartsOn);
    return (
      <GoalPill
        key={g.id}
        goal={g}
        plannedCount={c.planned}
        completedCount={c.completed}
        missedCount={c.missed}
        overrideTarget={c.overrideTarget}
        overrideUnit={c.overrideUnit}
        parentTitle={g.parentGoalId ? goals.find((p) => p.id === g.parentGoalId)?.title : undefined}
        draggable
        onRenameGoal={onRenameGoal}
        programLabel={getGoalProgramLabel(g, selectedDate)}
        dailyBacklogCount={c.dailyBacklogCount}
        onResolveBacklogDate={onToggleDate ? (isoDate) => onToggleDate(g.id, isoDate) : undefined}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Cycle filter button */}
      <button
        type="button"
        onClick={() => setActiveFilter(nextFilter.id)}
        className="flex w-full items-center justify-between rounded-lg bg-surfaceMuted px-3 py-1.5 text-left transition-colors hover:bg-line"
      >
        <span className="text-[12px] font-semibold text-text">
          {DRAWER_FILTERS.find((f) => f.id === activeFilter)?.label}
          {counts[activeFilter] > 0 && (
            <span className="ml-1.5 text-[11px] font-normal text-text-muted">{counts[activeFilter]}</span>
          )}
        </span>
        <span className="text-[11px] text-text-muted">{nextFilter.label} →</span>
      </button>

      {/* Goal list */}
      {activeFilter === "all" ? (
        <div className="flex flex-col gap-4">
          {CADENCE_SECTIONS.filter((s) => activeGoals.some((g) => g.cadence === s.cadence)).map((s) => (
            <div key={s.cadence}>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-text-muted">{s.label}</p>
              <div className="flex flex-col gap-2">
                {activeGoals.filter((g) => g.cadence === s.cadence).map(renderPill)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filteredGoals.length === 0
            ? <p className="text-[12px] text-text-subtle">No {activeFilter} goals.</p>
            : filteredGoals.map(renderPill)
          }
        </div>
      )}

      {/* Contextual action */}
      <a
        href={activeFilter === "all"
          ? "/goals"
          : activeFilter === "projects"
            ? "/goals?new=one-time"
            : `/goals?new=${activeFilter}`
        }
        className="mt-1 block text-center text-[11px] font-medium text-text-muted transition-colors hover:text-brand"
      >
        {activeFilter === "all" ? "Manage goals →" : `+ New ${activeFilter === "projects" ? "project" : activeFilter + " goal"}`}
      </a>
    </div>
  );
}
