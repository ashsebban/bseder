"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Plus, Search } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import { isGoalApplicableOnDate } from "@/features/goals/lib/goal-applicability";
import { computeRemainingCapacity } from "@/features/planner/lib/assignment-rules";
import { toIsoDate } from "@/lib/date";
import { cn } from "@/lib/cn";

type Props = {
  goals: Goal[];
  date: Date;
  assignments: DayAssignment[];
  excludedByGoal: Map<string, Set<string>>;
  getPlanDate: (goal: Goal) => string;
  onClose: () => void;
  onPlan: (goalId: string) => void;
};

const dateLabel = (date: Date) => date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });

export function MobileGoalSheet({ goals, date, assignments, excludedByGoal, getPlanDate, onClose, onPlan }: Props) {
  const [query, setQuery] = useState("");
  const iso = toIsoDate(date);

  const rows = goals.filter(goal => goal.title.toLowerCase().includes(query.trim().toLowerCase())).map(goal => {
    const planDate = getPlanDate(goal);
    const planned = assignments.some(a => a.goalId === goal.id && a.date === planDate && !a.skipped);
    const applicable = isGoalApplicableOnDate(goal, planDate, { excludedByGoal, mode: "manual" });
    const atCap = computeRemainingCapacity(goal, assignments, date) <= 0;
    const more = planned && goal.type === "quantified" && goal.cadence !== "daily" && !goal.lockInDays;
    const disabled = !applicable || atCap || (planned && !more);
    const status = planned && !more ? "Already planned" : !applicable ? "Not available on this date" : atCap ? "Period fully planned" : more ? "Add another session" : "Ready to plan";
    return { goal, planDate, planned, disabled, status, more };
  }).sort((a,b) => Number(a.disabled) - Number(b.disabled));

  return (
    <ResponsiveDialog open onClose={onClose} title="One of my goals" description={dateLabel(date)} bodyClassName="flex flex-col overflow-hidden"
      footer={<Link href="/goals" onClick={onClose} className="flex min-h-11 items-center justify-center rounded-lg text-sm font-semibold text-brand">See all goals</Link>}>
        <div className="shrink-0 border-b border-line px-4 py-3">
          <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-surfaceMuted px-3">
            <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
            <input type="search" aria-label="Find a goal" placeholder="Find a goal" value={query} onChange={e => setQuery(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base outline-none" />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2">
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-muted">{query ? "No matching goals." : "You have no active goals to plan."}</p>
          ) : rows.map(({goal, planDate, planned, disabled, status, more}) => (
            <div key={goal.id} className="flex min-w-0 items-center gap-3 border-b border-line/50 py-3 last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-text">{goal.title}</p>
                <p className="mt-1 text-xs capitalize text-text-muted">{goal.cadence === "one-time" ? "Project" : goal.cadence} · {status}</p>
                {planDate !== iso && <p className="mt-1 text-xs text-brand">Preferred date: {dateLabel(new Date(planDate + "T00:00:00"))}</p>}
              </div>
              <button type="button" disabled={disabled} onClick={() => onPlan(goal.id)} aria-label={disabled ? goal.title + ": " + status : "Plan " + goal.title} className={cn("flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-lg px-3 text-xs font-semibold", disabled ? "bg-surfaceMuted text-text-muted" : "bg-brand-soft text-brand")}>
                {planned && disabled ? <Check className="h-4 w-4 text-success" aria-hidden="true" /> : !disabled ? <Plus className="h-4 w-4" aria-hidden="true" /> : null}
                {disabled ? (planned ? "Planned" : "Unavailable") : (more ? "Add more" : "Plan")}
              </button>
            </div>
          ))}
        </div>
    </ResponsiveDialog>
  );
}
