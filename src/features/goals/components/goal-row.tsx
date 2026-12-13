"use client";

import { useState } from "react";
import { Pencil, Trash2, Check, X, Plus, Ellipsis, Flame } from "lucide-react";
import { TriColorProgressBar } from "@/features/goals/components/tri-color-progress-bar";
import { KillStreakModal } from "@/components/ui/modal";
import { DailyBacklogBadge } from "@/features/planner/components/daily-backlog-badge";
import { GoalOriginPill } from "@/features/goals/components/goal-origin-pill";
import type { DailyBacklogEntry } from "@/features/goals/lib/daily-backlog";
import { todayIso } from "@/lib/date";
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
  occurrenceDate?: string;
  doneOverride?: boolean;
  onUpdateProgress?: (newValue: number) => void;
  onToggleDate?: (isoDate: string) => void;
  dailyBacklogEntries?: DailyBacklogEntry[];
  onResolveBacklogDate?: (isoDate: string) => void;
  detailReferenceDate?: Date;
  onKillStreakAction?: (action: "forgive" | "backlog" | "track-failure" | "kill-streak" | "start-again" | "false-accusation") => void;
  doneLabel?: string;
  notDoneLabel?: string;
}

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
  occurrenceDate,
  doneOverride,
  onUpdateProgress,
  onToggleDate,
  dailyBacklogEntries = [],
  onResolveBacklogDate,
  detailReferenceDate,
  onKillStreakAction,
  doneLabel,
  notDoneLabel,
}: GoalRowProps) {
  const [updatingProgress, setUpdatingProgress] = useState(false);
  const [mobileMenu,setMobileMenu] = useState(false);
  const [inputValue, setInputValue] = useState(String(goal.current ?? 0));
  const [killStreakOpen, setKillStreakOpen] = useState(false);

  const todayIsoStr = occurrenceDate ?? getGoalOccurrenceDateForPlannerDate(goal, todayIso(), { now: new Date() });
  const isBinaryGoal = goal.type === "binary";
  const isDone = doneOverride ?? (isBinaryGoal && (rollupProgress
    ? goal.cadence==="daily"&&occurrenceDate ? !!goal.completedDates?.includes(todayIsoStr) : rollupProgress.done >= 1
    : (goal.completedDates?.includes(todayIsoStr) ?? false)));

  const isDirectQuantified = !isBinaryGoal && !!onUpdateProgress;
  const detail = detailOverride ?? (() => {
    if (isDirectQuantified) return null;
    if (isBinaryGoal && goal.cadence !== "daily" && rollupProgress?.total) {
      return rollupProgress.done >= 1 ? `Completed this ${goal.cadence==="weekly"?"week":goal.cadence==="monthly"?"month":"period"}` : `Not completed this ${goal.cadence==="weekly"?"week":goal.cadence==="monthly"?"month":"period"}`;
    }
    return buildGoalDetailText(goal, detailReferenceDate);
  })();
  const refDate = detailReferenceDate ?? new Date();
  const streak = showStreaks&&isBinaryGoal && goal.cadence === "daily" ? computeCurrentStreak(goal, refDate) : 0;
  const unit = goal.targetUnit ? ` ${goal.targetUnit}` : "";

  // Quantified rollups already arrive in display units, so GoalRow should render
  // rollup values as-is. Direct editable sections still use raw current/target
  // because the inline Add control writes to goal.current.
  const useRollupNumbers = !isBinaryGoal && !!rollupProgress && rollupProgress.total > 0 &&
    !isDirectQuantified;

  const numericLabel = (() => {
    if (isBinaryGoal) return null;
    if (useRollupNumbers && rollupProgress) {
      return `${rollupProgress.done}/${rollupProgress.total}${unit}`;
    }
    if (goal.current === undefined && goal.target === undefined) return null;
    const cur = goal.current ?? 0;
    if (goal.target !== undefined) return `${cur}/${goal.target}${unit}`;
    return `${cur}${unit}`;
  })();
  const binaryRollupLabel = isBinaryGoal && rollupProgress && rollupProgress.total > 0
    ? `${rollupProgress.done}/${rollupProgress.total}`
    : null;

  function handleUpdateConfirm() {
    const newVal = Number(inputValue);
    if (!inputValue.trim() || !Number.isFinite(newVal) || newVal < 0) return;
    if (goal.ifUnfinished === "kill-streak" && rollupProgress && newVal < rollupProgress.elapsed) {
      setKillStreakOpen(true);
      return;
    }
    onUpdateProgress?.(newVal);
    setUpdatingProgress(false);
  }

  function handleKillStreakAction(action: "forgive" | "backlog" | "track-failure" | "kill-streak" | "start-again" | "false-accusation") {
    setKillStreakOpen(false);
    setUpdatingProgress(false);
    onKillStreakAction?.(action);
  }

  const progressBar = (() => {
    if (!isBinaryGoal) {
      if (useRollupNumbers && rollupProgress) {
        return (
          <TriColorProgressBar
            done={rollupProgress.done}
            missed={0}
            total={rollupProgress.total}
            className="w-full"
          />
        );
      }
      if (goal.target !== undefined) {
        const cur = goal.current ?? 0;
        return (
          <TriColorProgressBar
            done={Math.min(cur, goal.target)}
            missed={0}
            total={goal.target}
            className="w-full"
          />
        );
      }
      return null;
    }
    if (!rollupProgress) return null;
    return (
      <TriColorProgressBar
        done={rollupProgress.done}
        missed={rollupProgress.missed}
        total={rollupProgress.total}
        className="w-full"
      />
    );
  })();

  return (
    <div className="group py-1 md:py-2">
      <div className="md:hidden">
        <div className="flex min-w-0 items-center gap-1">
          {isBinaryGoal&&onToggleDate ? <button type="button" aria-pressed={isDone} aria-label={(isDone?"Mark incomplete: ":"Mark done: ")+goal.title} onClick={()=>onToggleDate(todayIsoStr)} className="flex h-11 w-11 shrink-0 items-center justify-center"><span className={"flex h-5 w-5 items-center justify-center rounded-full border-2 "+(isDone?"border-success bg-success text-white":"border-slate-300")} >{isDone&&<Check className="h-3.5 w-3.5" strokeWidth={3}/>}</span></button> : null}
          <div className="min-w-0 flex-1">
            {(onOpen||onEdit) ? <button type="button" onClick={onOpen??onEdit} className="flex min-h-11 w-full items-center rounded-lg text-left text-sm font-semibold leading-snug text-text"><span className="break-words">{goal.title}</span></button> : <p className="break-words text-sm font-semibold text-text">{goal.title}</p>}
            <div className="flex flex-wrap items-center gap-1.5 text-xs leading-snug text-text-muted">{detail&&<span>{detail}</span>}{streak>0&&<span className="font-semibold text-orange-600">{streak}d streak</span>}</div>
            <DailyBacklogBadge goalTitle={goal.title} entries={dailyBacklogEntries} onResolveDate={onResolveBacklogDate}/>
          </div>
          {!isBinaryGoal&&onLog&&<button type="button" onClick={onLog} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 px-1 text-xs font-semibold text-brand">Log in calendar</button>}
          {!isBinaryGoal&&onUpdateProgress&&!updatingProgress?<button type="button" onClick={()=>{setInputValue(String(goal.current??0));setUpdatingProgress(true);}} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 px-1 text-xs font-semibold text-brand"><Plus className="h-3.5 w-3.5"/>Log</button> : null}
          {showMenu&&(onEdit||onDelete)&&<button type="button" aria-label={"Actions for "+goal.title} aria-expanded={mobileMenu} onClick={()=>setMobileMenu(v=>!v)} className="flex h-11 w-11 shrink-0 items-center justify-center text-text-muted"><Ellipsis className="h-5 w-5"/></button>}
        </div>
        {(!isBinaryGoal || (rollupProgress && rollupProgress.total>1)) && <div className="mt-1 flex items-center gap-2"><div className="min-w-0 flex-1">{progressBar}</div><span className="text-xs font-semibold tabular-nums text-text-muted">{numericLabel??binaryRollupLabel}</span></div>}
        {updatingProgress&&<div className="mt-2 flex flex-wrap items-center gap-1.5"><input aria-label="Progress amount" type="number" min={0} value={inputValue} onChange={e=>setInputValue(e.target.value)} className="min-h-11 w-20 rounded-lg border border-line px-2 text-base"/><span className="text-xs text-text-muted">{goal.targetUnit}</span><button type="button" onClick={handleUpdateConfirm} className="min-h-11 rounded-lg bg-brand px-3 text-xs font-semibold text-white">Save</button><button type="button" onClick={()=>setUpdatingProgress(false)} className="min-h-11 px-2 text-xs text-text-muted">Cancel</button></div>}
        {mobileMenu&&<div className="mt-1 flex items-center justify-end gap-2 rounded-lg bg-slate-50 px-2">{onEdit&&<button type="button" className="flex min-h-11 items-center gap-1 text-xs font-semibold text-brand" onClick={()=>{setMobileMenu(false);onEdit();}}><Pencil className="h-3.5 w-3.5"/>Edit goal</button>}{onDelete&&<button type="button" className="flex min-h-11 items-center gap-1 px-2 text-xs font-semibold text-red-600" onClick={()=>{if(window.confirm("Delete "+goal.title+"?")){setMobileMenu(false);onDelete();}}}><Trash2 className="h-3.5 w-3.5"/>Delete</button>}</div>}
      </div>
      <div className="hidden min-w-0 flex-col gap-2 md:flex lg:flex-row lg:items-center lg:gap-3">
        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
            {(onOpen||onEdit)?<button type="button" onClick={onOpen??onEdit} className="min-w-0 break-words text-left font-semibold text-text hover:text-brand lg:truncate">{goal.title}</button>:<span className="break-words font-semibold text-text lg:truncate">{goal.title}</span>}
            {streak >= 1 ? (
              <span className="shrink-0 rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">
                <Flame className="inline h-3 w-3"/> {streak}
              </span>
            ) : null}
            <GoalOriginPill goal={goal} />
            <DailyBacklogBadge
              goalTitle={goal.title}
              entries={dailyBacklogEntries}
              onResolveDate={onResolveBacklogDate}
            />
          </div>
          {detail ? (
            <p className="mt-0.5 break-words text-xs text-text-muted lg:truncate">{detail}</p>
          ) : null}
        </div>

        {/* Right side */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:shrink-0 lg:grid-cols-[7rem_5.75rem_6.5rem_3.5rem] xl:grid-cols-[10rem_7rem_7rem_3.5rem] lg:gap-3">
          <div className="min-w-0">{(!isBinaryGoal || (rollupProgress?.total ?? 0)>1) && progressBar}</div>

          {updatingProgress ? (
            <div className="col-span-2 flex min-w-0 justify-start lg:justify-end">
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={goal.target !== undefined ? goal.target + (goal.backlog ?? 0) : undefined}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleUpdateConfirm();
                    if (e.key === "Escape") setUpdatingProgress(false);
                  }}
                  className="w-20 rounded-lg border border-line bg-white px-2 py-1 text-sm font-medium text-text focus:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/15"
                  autoFocus
                />
                {goal.targetUnit ? (
                  <span className="text-sm font-medium text-text-muted">{goal.targetUnit}</span>
                ) : null}
                <button
                  type="button"
                  onClick={handleUpdateConfirm}
                  className="flex h-11 w-11 items-center justify-center lg:h-7 lg:w-7 rounded-lg bg-brand text-white transition hover:bg-brand/90"
                  aria-label="Confirm"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setUpdatingProgress(false)}
                  className="flex h-11 w-11 items-center justify-center lg:h-7 lg:w-7 rounded-lg border border-line bg-surface text-text-muted transition hover:bg-surface-muted"
                  aria-label="Cancel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="min-w-0 text-right">
                {binaryRollupLabel ? (
                  <span className="text-sm font-semibold tabular-nums text-text-muted">{binaryRollupLabel}</span>
                ) : numericLabel ? (
                  <span className="text-sm font-semibold tabular-nums text-text-muted">{numericLabel}</span>
                ) : null}
              </div>

              <div className="flex min-w-0 justify-start">
            {/* Binary: labeled pill button */}
            {isBinaryGoal && onToggleDate ? (
              <button
                type="button"
                onClick={() => onToggleDate(todayIsoStr)}
                className={`flex flex-wrap items-center gap-1.5 min-h-11 rounded-full border px-3 py-1 text-xs lg:min-h-0 font-semibold transition-all duration-150 ${
                  isDone
                    ? "border-success/40 bg-success/10 text-success hover:bg-success/20"
                    : "border-line bg-white text-text-muted hover:border-brand/40 hover:text-brand"
                }`}
              >
                {isDone ? (
                  <>
                    <Check className="h-3 w-3" strokeWidth={2.5} />
                    {doneLabel ?? "Done"}
                  </>
                ) : (
                  notDoneLabel ?? "Mark done"
                )}
              </button>
            ) : onLog ? <button type="button" onClick={onLog} className="min-h-11 text-xs font-semibold text-brand">Log in calendar</button> : onUpdateProgress ? (
              /* Quantified: add-progress button */
              <button
                type="button"
                onClick={() => { setInputValue(String(goal.current ?? 0)); setUpdatingProgress(true); }}
                className="flex items-center gap-1 min-h-11 rounded-full border border-line bg-white px-2.5 py-1 text-xs lg:min-h-0 font-semibold text-text-muted transition hover:border-brand/40 hover:text-brand"
                title="Update progress"
              >
                <Plus className="h-3 w-3" />
                Update
              </button>
            ) : null}
              </div>
            </>
          )}

          {/* Hover-reveal edit + delete */}
          <div className="flex items-center justify-end gap-0.5">
            {showMenu && !updatingProgress ? (
              <div className="flex items-center gap-0.5 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                {onEdit ? (
                  <button
                    type="button"
                    onClick={onEdit}
                    className="flex h-11 w-11 items-center justify-center lg:h-7 lg:w-7 rounded-lg text-text-subtle transition hover:bg-surface-muted hover:text-text"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    onClick={()=>{if(window.confirm("Delete "+goal.title+"?"))onDelete();}}
                    className="flex h-11 w-11 items-center justify-center lg:h-7 lg:w-7 rounded-lg text-text-subtle transition hover:bg-red-50 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Backlog chip */}
      {goal.backlog && goal.backlog > 0 && goal.type !== "binary" ? (
        <div className="mt-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
            Backlog: {goal.backlog} {goal.targetUnit ?? "units"}
          </span>
        </div>
      ) : null}

      <KillStreakModal
        open={killStreakOpen}
        goalTitle={goal.title}
        onForgive={() => handleKillStreakAction("forgive")}
        onBacklog={() => handleKillStreakAction("backlog")}
        onTrackFailure={() => handleKillStreakAction("track-failure")}
        onKillStreak={() => handleKillStreakAction("kill-streak")}
        onStartAgain={() => handleKillStreakAction("start-again")}
        onFalseAccusation={() => handleKillStreakAction("false-accusation")}
      />
    </div>
  );
}
