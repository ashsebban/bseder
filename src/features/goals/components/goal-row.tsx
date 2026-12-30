"use client";

import { useState } from "react";
import { Pencil, Archive, Check, X, Plus, Minus, Ellipsis, Flame } from "lucide-react";
import { cn } from "@/lib/cn";
import { AmountRing } from "@/features/goals/components/amount-ring";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import { DailyBacklogBadge } from "@/features/planner/components/daily-backlog-badge";
import { GoalOriginPill } from "@/features/goals/components/goal-origin-pill";
import type { DailyBacklogEntry } from "@/features/goals/lib/daily-backlog";
import { Reading } from "./daily-learning";
import { todayIso, parseIsoDate } from "@/lib/date";
import { buildGoalDetailText, computeCurrentStreak } from "@/features/goals/lib/goal-progress";
import { getGoalOccurrenceDateForPlannerDate } from "@/features/calendar/lib/goal-day";
import type { Goal } from "@/features/goals/types/goal";
import type { RollupProgress } from "@/features/goals/lib/goal-progress";

interface GoalRowProps {
  showStreaks?:boolean;
  goal: Goal;
  showMenu?: boolean;
  rollupProgress?: RollupProgress;
  detailOverride?: string;
  onDelete?: () => void;
  onEdit?: () => void;
  onOpen?: () => void;
  onLog?: () => void;
  /** For a goal with a daily amount, such as twice a day: today's count, changed right on the row. */
  amount?: { done: number; target: number; onChange: (done: number) => void };
  occurrenceDate?: string;
  doneOverride?: boolean;
  onToggleDate?: (isoDate: string) => void;
  dailyBacklogEntries?: DailyBacklogEntry[];
  onResolveBacklogDate?: (isoDate: string) => void;
  detailReferenceDate?: Date;
}

/**
 * One goal in a list. There is one of everything here, and the screen width decides where it sits:
 * a phone or tablet has the tick circle first and the bar underneath; a computer has it all in columns on one line.
 */
export function GoalRow({
  goal,
  showStreaks=true,
  showMenu = false,
  rollupProgress,
  detailOverride,
  onDelete,
  onEdit,
  onOpen,
  onLog,
  amount,
  occurrenceDate,
  doneOverride,
  onToggleDate,
  dailyBacklogEntries = [],
  onResolveBacklogDate,
  detailReferenceDate,
}: GoalRowProps) {
  const [typing, setTyping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const todayIsoStr = occurrenceDate ?? getGoalOccurrenceDateForPlannerDate(goal, todayIso(), { now: new Date() });
  const isBinaryGoal = goal.type === "binary";
  const isDone = doneOverride ?? (isBinaryGoal && (rollupProgress
    ? goal.cadence==="daily"&&occurrenceDate ? !!goal.completedDates?.includes(todayIsoStr) : rollupProgress.done >= 1
    : (goal.completedDates?.includes(todayIsoStr) ?? false)));

  const detail = detailOverride ?? (() => {
    if (isBinaryGoal && goal.cadence !== "daily" && rollupProgress?.total) {
      return rollupProgress.done >= 1 ? `Completed this ${goal.cadence==="weekly"?"week":goal.cadence==="monthly"?"month":"period"}` : `Not completed this ${goal.cadence==="weekly"?"week":goal.cadence==="monthly"?"month":"period"}`;
    }
    return buildGoalDetailText(goal, detailReferenceDate);
  })();
  const refDate = detailReferenceDate ?? new Date();
  const streak = showStreaks&&isBinaryGoal && goal.cadence === "daily" ? computeCurrentStreak(goal, refDate) : 0;
  const unit = goal.targetUnit ? ` ${goal.targetUnit}` : "";

  const bar = rollupProgress && (isBinaryGoal || rollupProgress.total > 0) ? { ...rollupProgress, missed: isBinaryGoal ? rollupProgress.missed : 0 }
    : !isBinaryGoal && goal.target !== undefined ? { done: Math.min(goal.current ?? 0, goal.target), missed: 0, total: goal.target } : null;
  const count = isBinaryGoal ? (rollupProgress?.total ? `${rollupProgress.done}/${rollupProgress.total}` : null)
    : rollupProgress?.total ? `${rollupProgress.done}/${rollupProgress.total}${unit}`
    : goal.target !== undefined ? `${goal.current ?? 0}/${goal.target}${unit}`
    : goal.current !== undefined ? `${goal.current}${unit}` : null;
  const showBar = !!bar && (!isBinaryGoal || bar.total > 1);

  // A few times a day: each tap adds one. Ten pages: type the number.
  const byTap = !!amount && amount.target <= 6;
  const amountMet = !!amount && amount.done >= amount.target;
  function tapAmount() {
    if (!amount) return;
    if (byTap) amount.onChange(amountMet ? amount.done - 1 : amount.done + 1);
    else { setInputValue(String(amount.done)); setTyping(true); }
  }
  function saveAmount() {
    const value = Number(inputValue);
    if (!amount || !inputValue.trim() || !Number.isFinite(value) || value < 0) return;
    amount.onChange(Math.min(Math.round(value), amount.target));
    setTyping(false);
  }

  /** The one thing to press: a circle on a phone, a labeled pill on a computer. */
  const tick = isBinaryGoal && onToggleDate ? {
    done: isDone, name: `${isDone ? "Mark incomplete" : "Mark done"}: ${goal.title}`, press: () => onToggleDate(todayIsoStr),
    ring: <AmountRing done={isDone ? 1 : 0} target={1} />, pill: "Mark done",
  } : amount ? {
    done: amountMet, name: `${byTap ? (amountMet ? "Take one back" : "Add one") : "Update amount"}: ${goal.title}, ${amount.done} of ${amount.target}`, press: tapAmount,
    ring: <AmountRing done={amount.done} target={amount.target} />, pill: byTap ? <><Plus className="h-3 w-3" aria-hidden />Add</> : "Update",
  } : null;
  const tools = showMenu ? [
    ...(onEdit ? [{ label: "Edit goal", icon: Pencil, run: onEdit, phone: "max-lg:text-brand", desktop: "lg:hover:bg-surfaceMuted lg:hover:text-text" }] : []),
    ...(onDelete ? [{ label: "Archive", icon: Archive, run: onDelete, phone: "max-lg:text-destructive", desktop: "lg:hover:bg-destructive-soft lg:hover:text-destructive" }] : []),
  ] : [];
  const open = onOpen ?? onEdit;
  // Hidden on a phone when the circle already says it.
  const barOnPhone = !amount && showBar;

  return (
    <div data-row className="group py-1.5 md:py-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-1 lg:grid lg:grid-cols-[minmax(0,1fr)_7rem_5.75rem_6.5rem_3.5rem] lg:gap-x-3 xl:grid-cols-[minmax(0,1fr)_10rem_7rem_7rem_3.5rem]">
        <div className="min-w-0 flex-1 lg:col-start-1 lg:row-start-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 lg:flex-nowrap">
            {/* The place to press is taller than the words. It lies over the row, so it takes no room between the title and the line under it. */}
            {open ? <button type="button" onClick={open} className="relative min-w-0 break-words text-left text-sm font-semibold leading-snug text-text before:absolute before:-inset-x-1 before:-bottom-4 before:-top-3 before:content-[''] hover:text-brand md:text-base lg:truncate lg:before:hidden">{goal.title}</button>
              : <span className="min-w-0 break-words text-sm font-semibold text-text md:text-base lg:truncate">{goal.title}</span>}
            {streak > 0 && <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-bold text-accent" title={`${streak} day streak`}><Flame className="inline h-3 w-3" aria-hidden /> {streak}</span>}
            <span className="hidden shrink-0 md:contents"><GoalOriginPill goal={goal} /></span>
            <DailyBacklogBadge goalTitle={goal.title} entries={dailyBacklogEntries} onResolveDate={onResolveBacklogDate} />
          </div>
          {goal.programKey && <div className="relative"><Reading program={goal.programKey} date={parseIsoDate(todayIsoStr) ?? refDate} /></div>}
          {goal.id.startsWith("chavrusa-") && !goal.id.startsWith("chavrusa-siyum-") &&
            <a className="relative inline-flex min-h-11 items-center text-sm font-semibold text-brand" href={"/chavrusas?with=" + encodeURIComponent(goal.id.slice(9))}>View learning progress</a>}
          {detail ? <p className="mt-0.5 break-words text-xs leading-snug text-text-muted lg:truncate lg:leading-4">{detail}</p> : null}
        </div>

        <div className={cn("order-last mt-1 basis-full items-center gap-2 lg:contents", barOnPhone ? "flex" : "hidden")}>
          <div className="min-w-0 flex-1 lg:col-start-2 lg:row-start-1">{showBar && bar && <TriColorProgressBar done={bar.done} missed={bar.missed} total={bar.total} />}</div>
          <span className={cn("text-xs font-semibold tabular-nums text-text-muted lg:col-start-3 lg:row-start-1 lg:text-right lg:text-sm", typing && "lg:hidden")}>{count}</span>
        </div>

        {tick ? (
          <button type="button" aria-label={tick.name} onClick={tick.press} className={cn("group/tick order-first flex h-11 w-11 shrink-0 items-center justify-center lg:order-none lg:col-start-4 lg:row-start-1 lg:h-auto lg:w-auto lg:justify-self-start lg:rounded-full", typing && "lg:hidden")}>
            <span className="lg:hidden">{tick.ring}</span>
            <span className={cn("hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-150 lg:flex",
              tick.done ? "border-success/40 bg-success/10 text-success group-hover/tick:bg-success/20" : "border-line bg-surface text-text-muted group-hover/tick:border-brand/40 group-hover/tick:text-brand")}>
              {tick.done ? <><Check className="h-3 w-3" strokeWidth={2.5} aria-hidden />Done</> : tick.pill}
            </span>
          </button>
        ) : !isBinaryGoal && onLog ? (
          <button type="button" onClick={onLog} className="min-h-11 shrink-0 px-1 text-xs font-semibold text-brand lg:col-start-4 lg:row-start-1 lg:justify-self-start lg:px-0">Log in calendar</button>
        ) : null}

        {amount && byTap && amount.done > 0 && !amountMet && (
          <button type="button" aria-label={"Take one back: " + goal.title} onClick={() => amount.onChange(amount.done - 1)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surfaceMuted hover:text-text lg:col-start-4 lg:row-start-1 lg:h-7 lg:w-7 lg:justify-self-end"><Minus className="h-4 w-4" aria-hidden /></button>
        )}

        {typing && amount && (
          <div className="order-last mt-1 flex basis-full flex-wrap items-center gap-1.5 lg:order-none lg:col-span-2 lg:col-start-3 lg:row-start-1 lg:mt-0 lg:justify-end">
            <input
              autoFocus aria-label="Amount done today" type="number" inputMode="numeric" min={0} max={amount.target} value={inputValue}
              onFocus={(e) => e.target.select()} onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveAmount(); if (e.key === "Escape") setTyping(false); }}
              className="min-h-11 w-20 rounded-lg border border-line bg-surface px-2 text-base font-medium text-text focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/15 lg:min-h-0 lg:py-1 lg:text-sm"
            />
            {goal.targetUnit ? <span className="text-sm font-medium text-text-muted">{goal.targetUnit}</span> : null}
            <button type="button" aria-label="Save" onClick={saveAmount} className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-onBrand transition hover:bg-brand/90 lg:h-7 lg:w-7"><Check className="h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden /></button>
            <button type="button" aria-label="Cancel" onClick={() => setTyping(false)} className="flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-text-muted transition hover:bg-surfaceMuted lg:h-7 lg:w-7"><X className="h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden /></button>
          </div>
        )}

        {tools.length > 0 && <>
          <button type="button" aria-label={"Actions for " + goal.title} aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)} className="flex h-11 w-11 shrink-0 items-center justify-center text-text-muted lg:hidden"><Ellipsis className="h-5 w-5" aria-hidden /></button>
          <div className={cn("order-last mt-1 basis-full items-center justify-end gap-2 rounded-lg bg-surfaceMuted px-2 lg:order-none lg:col-start-5 lg:row-start-1 lg:mt-0 lg:gap-0.5 lg:bg-transparent lg:px-0 lg:opacity-0 lg:transition-opacity lg:group-focus-within:opacity-100 lg:group-hover:opacity-100", menuOpen ? "flex" : "hidden", typing ? "lg:hidden" : "lg:flex")}>
            {tools.map(({ label, icon: Icon, run, phone, desktop }) => (
              <button key={label} type="button" title={label} onClick={() => { setMenuOpen(false); run(); }} className={cn("flex min-h-11 items-center gap-1 px-1 text-xs font-semibold lg:h-7 lg:min-h-0 lg:w-7 lg:justify-center lg:rounded-lg lg:px-0 lg:text-text-subtle lg:transition", phone, desktop)}>
                <Icon className="h-3.5 w-3.5" aria-hidden /><span className="lg:sr-only">{label}</span>
              </button>
            ))}
          </div>
        </>}
      </div>

      {/* Backlog chip */}
      {goal.backlog && goal.backlog > 0 && goal.type !== "binary" ? (
        <div className="mt-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
            Backlog: {goal.backlog} {goal.targetUnit ?? "units"}
          </span>
        </div>
      ) : null}
    </div>
  );
}
