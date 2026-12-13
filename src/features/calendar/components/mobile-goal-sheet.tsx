"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, Plus, Search, X } from "lucide-react";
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const iso = toIsoDate(date);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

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
    <dialog
      ref={dialogRef}
      aria-labelledby="mobile-plan-goal-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden rounded-t-3xl border-0 bg-white p-0 text-text shadow-panel backdrop:bg-slate-900/35"
    >
      <div className="flex max-h-[min(82dvh,720px)] flex-col">
        <div className="shrink-0 border-b border-line px-4 pb-3 pt-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="mobile-plan-goal-title" className="text-xl font-bold">Plan a goal</h2>
            <button type="button" autoFocus onClick={onClose} aria-label="Close goal library" className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-text-muted"><X className="h-5 w-5" /></button>
          </div>
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-text-muted"><CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" />{dateLabel(date)}</div>
          <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface-muted px-3">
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
              <button type="button" disabled={disabled} onClick={() => onPlan(goal.id)} aria-label={disabled ? goal.title + ": " + status : "Plan " + goal.title} className={cn("flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-xs font-semibold", disabled ? "bg-surface-muted text-text-muted" : "bg-brand-soft text-brand")}>
                {planned && disabled ? <Check className="h-4 w-4 text-success" aria-hidden="true" /> : !disabled ? <Plus className="h-4 w-4" aria-hidden="true" /> : null}
                {disabled ? (planned ? "Planned" : "Unavailable") : (more ? "Add more" : "Plan")}
              </button>
            </div>
          ))}
        </div>
        <div className="shrink-0 border-t border-line bg-white px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link href="/goals" onClick={onClose} className="flex min-h-11 items-center justify-center rounded-xl text-sm font-semibold text-brand">Manage goals</Link>
        </div>
      </div>
    </dialog>
  );
}
