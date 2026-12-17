"use client";

import { cn } from "@/lib/cn";
import type { GoalTimeState } from "@/features/calendar/lib/goal-time-window";

export type GoalItemStatus =
  | "available"
  | "not-yet"
  | "due-soon"
  | "missed"
  | "completed"
  | "completed-late"
  | "backlog"
  | "behind-pace";

const STATUS_LABELS: Record<Exclude<GoalItemStatus, "available" | "completed">, string> = {
  "not-yet": "Not yet",
  "due-soon": "Due soon",
  missed: "Missed",
  "completed-late": "Late",
  backlog: "Owed",
  "behind-pace": "Behind",
};

export function getGoalItemStatus({
  completed,
  completedAfterWindow,
  timeState,
  countdownUrgent,
  isPast,
}: {
  completed: boolean;
  completedAfterWindow?: boolean;
  timeState: GoalTimeState;
  countdownUrgent?: boolean;
  isPast?: boolean;
}): GoalItemStatus {
  if (completed) return completedAfterWindow ? "completed-late" : "completed";
  if (isPast) return "missed";
  if (timeState === "expired") return "missed";
  if (timeState === "not-yet") return "not-yet";
  if (countdownUrgent) return "due-soon";
  return "available";
}

export function goalStatusRowClass(status: GoalItemStatus): string {
  if (status === "missed") return "goal-row-missed border border-destructive-line/50 bg-destructive-soft/45 hover:bg-destructive-soft/70";
  if (status === "due-soon") return "border border-warning-line/70 bg-warning-soft/60 hover:bg-warning-soft";
  if (status === "not-yet") return "bg-surface-muted/50 hover:bg-surface-muted";
  if (status === "completed-late") return "goal-row-done bg-success-soft/40 hover:bg-success-soft/70";
  if (status === "completed") return "goal-row-done bg-success-soft/45 hover:bg-success-soft/70";
  if (status === "backlog") return "border border-brand/20 bg-brand-soft/50 hover:bg-brand-soft";
  if (status === "behind-pace") return "border border-warning-line/60 bg-warning-soft/50 hover:bg-warning-soft";
  return "hover:bg-surface-muted";
}

export function goalStatusTitleClass(status: GoalItemStatus): string {
  if (status === "completed" || status === "completed-late") {
    return "text-text-subtle line-through decoration-text-subtle/60";
  }
  return "text-text";
}

export function goalStatusSubtitleClass(status: GoalItemStatus): string {
  if (status === "missed") return "text-destructive-strong";
  if (status === "due-soon" || status === "behind-pace") return "text-warning-strong";
  if (status === "completed-late") return "text-text-subtle";
  if (status === "backlog") return "text-brand";
  return "text-text-muted";
}

export function goalStatusCheckboxClass(status: GoalItemStatus, checked: boolean): string | undefined {
  if (checked) return undefined;
  if (status === "missed") return "border-destructive-line bg-destructive-soft/50 hover:border-destructive";
  if (status === "due-soon") return "border-warning-line bg-warning-soft/50 hover:border-warning";
  if (status === "not-yet") return "border-line bg-transparent";
  return undefined;
}

export function GoalStatusPill({
  status,
  label,
  className,
}: {
  status: GoalItemStatus;
  label?: string;
  className?: string;
}) {
  if (status === "available" || status === "completed") return null;
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-[2px] text-[9.5px] font-semibold tracking-wide",
        status === "missed" && "bg-destructive-soft text-destructive-strong",
        (status === "due-soon" || status === "behind-pace") && "bg-warning-soft text-warning-strong",
        status === "completed-late" && "bg-success-soft text-success",
        status === "not-yet" && "bg-surface-muted text-text-muted",
        status === "backlog" && "bg-brand-soft text-brand",
        className,
      )}
    >
      {label ?? STATUS_LABELS[status]}
    </span>
  );
}
