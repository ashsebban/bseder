"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Plus, Compass, SlidersHorizontal } from "lucide-react";
import { AddButton } from "@/components/ui/add-button";
import { PageBar } from "@/components/ui/page-bar";
import { SegmentedTabs } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { MobileGoalsProgress } from "@/features/goals/components/mobile-goals-progress";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { GoalRow } from "@/features/goals/components/goal-row";
import { SyncPausedBanner } from "./sync-paused-banner";
import { ManageGoals, remember } from "./manage-goals";
import { backup, currentWeekly, isOnceAWeek, type HistoryState } from "../lib/history-edits";
import { GoalDetails } from "@/features/goals/components/goal-details";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { getGoalTimeStateForNow } from "@/features/calendar/lib/goal-time-window";
import { getGoalOccurrenceDateForPlannerDate } from "@/features/calendar/lib/goal-day";
import { fastYearProgress } from "@/features/goals/lib/fast-days";
import { FAST_GOAL_ID, isGoalApplicableOnDate } from "@/features/goals/lib/goal-applicability";
import { NewGoalForm } from "@/features/goals/components/new-goal-form";
import type { Milestone } from "@/features/goals/types/goal";
import { computeRollupProgress, computeCrossperiodProgress, buildExcludedDates, getPeriodBoundsForCadence } from "@/features/goals/lib/goal-progress";
import { endOfWeek, parseIsoDate, startOfDay, startOfWeek, toIsoDate, dayText } from "@/lib/date";
import { saveDayAssignments } from "@/features/planner/lib/day-assignment-store";
import { materializePlannerWeekAssignments } from "@/features/planner/lib/materialize-goal-assignments";
import { dayAmount, setDayAmount } from "@/features/goals/lib/day-amount";
import { updateParentProgress } from "@/features/goals/lib/goal-mutations";
import { setBinaryCompletion,isBinaryOccurrenceComplete } from "@/features/goals/lib/goal-completion";
import { getDailyBacklogEntries } from "@/features/goals/lib/daily-backlog";
import type { Goal, GoalCadence } from "@/features/goals/types/goal";
import type { RollupProgress } from "@/features/goals/lib/goal-progress";
import { HDate } from "@hebcal/core";
import { useDevicePreferences } from "@/features/settings/hooks/use-device-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import { AddGoalsModal } from "@/features/goals/components/add-goals-modal";
import { useGoalsSync } from "@/features/goals/hooks/use-goals-sync";
import { ProjectGoalsView } from "@/features/goals/components/project-goals-view";

type ActiveFilter = GoalCadence | "seasonal";

const CADENCE_OPTIONS: { label: string; value: ActiveFilter }[] = [
  { label: "Projects", value: "one-time" },
  { label: "Seasonal", value: "seasonal" },
  { label: "Yearly", value: "yearly" },
  { label: "Monthly", value: "monthly" },
  { label: "Weekly", value: "weekly" },
  { label: "Daily", value: "daily" },
];

const CADENCE_CONFIG: Record<GoalCadence, { label: string; short: string; rollups: GoalCadence[] }> = {
  "one-time": { label: "Project", short: "once", rollups: [] },
  project: { label: "Project", short: "project", rollups: ["monthly", "weekly", "daily"] },
  seasonal: { label: "Seasonal", short: "season", rollups: ["daily"] },
  yearly: { label: "Yearly", short: "year", rollups: ["monthly", "weekly", "daily"] },
  monthly: { label: "Monthly", short: "month", rollups: ["weekly", "daily"] },
  weekly: { label: "Weekly", short: "week", rollups: ["daily"] },
  daily: { label: "Daily", short: "day", rollups: [] },
};


export function GoalsWorkspace({ storageScope, initialPreferences, initialOpenCadence }: { storageScope: string; initialPreferences?: Partial<CalendarPreferences>; initialOpenCadence?: string }) {
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("daily");
  const [section,setSection] = useState<"goals"|"progress">("goals");
  const [showAll,setShowAll] = useState(true);
  const [collapsedGroups,setCollapsedGroups] = useState<Partial<Record<ActiveFilter,boolean>>>({});
  const [flexibleCreate,setFlexibleCreate] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerCadence, setDrawerCadence] = useState<GoalCadence>("daily");
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [detailGoalId,setDetailGoalId] = useState<string|null>(null);
  const [clock,setClock] = useState(()=>new Date());
  useEffect(()=>{const timer=window.setInterval(()=>setClock(new Date()),60_000);return()=>window.clearInterval(timer);},[]);
  const [packsDrawerOpen, setPacksDrawerOpen] = useState(false);
  const [expandedRollups, setExpandedRollups] = useState<Partial<Record<GoalCadence, boolean>>>({});
  const [upcomingExpanded, setUpcomingExpanded] = useState(false);

  const {prefs:devicePrefs,ready:deviceReady}=useDevicePreferences(storageScope);
  useEffect(()=>{if(!deviceReady||initialOpenCadence)return;setSection(devicePrefs.goalsStartView);setCollapsedGroups(devicePrefs.collapseLongTermGoals?{weekly:true,monthly:true,yearly:true,seasonal:true,"one-time":true,project:true}:{});},[deviceReady,storageScope,initialOpenCadence]);
  const { preferences, updatePreference } = useCalendarPreferences(initialPreferences, storageScope);
  const { goals, setGoals, dayAssignments, setDayAssignments, storageLoaded,serverHydrated,syncError,retrySync,review,resolve } = useGoalsSync(storageScope);

  useEffect(() => {
    if (!initialOpenCadence) return;
    // So that reloading the page doesn't open it again.
    window.history.replaceState(window.history.state, "", "/goals");
    if (initialOpenCadence === "goal") { openCreate(); return; } // "New goal" on the calendar
    const valid = ["daily", "weekly", "monthly", "yearly", "one-time", "seasonal"];
    if (!valid.includes(initialOpenCadence)) return;
    const filter = initialOpenCadence as ActiveFilter;
    setActiveFilter(filter);
    setShowAll(false);
    setDrawerCadence(filter === "seasonal" ? "daily" : filter as GoalCadence);
    setEditingGoal(null);
    setDrawerOpen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const [manage,setManage]=useState<string|null>(null);
  const state={goals,rows:dayAssignments};
  function apply(state:HistoryState){
    setGoals(state.goals);
    setDayAssignments(state.rows);
  }
  function saveRecord(result:HistoryState,date:string){
    if(!serverHydrated||syncError)throw Error("Wait for sync before editing history.");
    const goal=result.goals[0];
    const next={goals:goals.map(g=>g.id===goal.id?goal:g),rows:result.rows};
    remember(storageScope,backup(state,next,[goal.id],date,date,goal.title+" · "+date));
    apply(next);
    return true;
  }
  const today = startOfDay(clock);
  const todayIso = toIsoDate(today);

  const seasonalGoals = goals.filter(
    (g) => !!g.endDate && g.endDate >= todayIso && g.status !== "archived" && g.status !== "paused" && g.status !== "done",
  );
  const directGoals = activeFilter === "seasonal"
    ? seasonalGoals
    : goals.filter((g) => g.cadence === activeFilter && !g.endDate && g.status!=="archived" && g.status!=="paused");
  const rollupCadences = activeFilter === "seasonal" ? [] : CADENCE_CONFIG[activeFilter as GoalCadence].rollups;

  const drawerTitle = flexibleCreate && !editingGoal ? "New goal" : editingGoal
    ? `Edit ${CADENCE_CONFIG[editingGoal.cadence].label} Goal`
    : activeFilter === "seasonal"
    ? "New Seasonal Goal"
    : `New ${CADENCE_CONFIG[activeFilter as GoalCadence].label} Goal`;

  function toggleRollupSection(cadence: GoalCadence) {
    setExpandedRollups((prev) => ({ ...prev, [cadence]: !(prev[cadence] ?? false) }));
  }

  function handleSave(goal: Goal) {
    const nextGoals = (() => {
      const idx = goals.findIndex((g) => g.id === goal.id);
      if (idx >= 0) {
        const updated = [...goals];
        const original=goals[idx];
        const dates=original.excludes?.individual?.filter(k=>k.startsWith("date:"))??[];
        const keys=[...new Set([...(goal.excludes?.individual??[]),...dates])];
        updated[idx] = {...goal,completedDates:original.completedDates,exclusions:keys,excludes:{...goal.excludes,individual:keys}};
        return updated;
      }
      return [...goals, goal];
    })();

    setGoals(nextGoals);
    const weekStart = startOfWeek(today);
    const weekEnd = endOfWeek(today);
    const excludedByGoal = new Map<string, Set<string>>();
    for (const nextGoal of nextGoals) {
      if (!nextGoal.excludes?.categories?.length && !nextGoal.excludes?.individual?.length) continue;
      excludedByGoal.set(
        nextGoal.id,
        buildExcludedDates(
          weekStart,
          weekEnd,
          nextGoal.excludes?.categories ?? [],
          nextGoal.excludes?.individual ?? [],
        ),
      );
    }
    const updatedAssignments = materializePlannerWeekAssignments(nextGoals, dayAssignments, today, excludedByGoal);
    if (updatedAssignments !== dayAssignments) {
      setDayAssignments(updatedAssignments);
      saveDayAssignments(storageScope, updatedAssignments);
    }
  }

  function handleDelete(id: string) {
    if (!window.confirm("Archive this goal? You can restore it with its history under Manage.")) return;
    setGoals(prev=>prev.map(g=>g.id===id?{...g,status:"archived" as const}:g));
  }

  function handleAddPackGoal(goal: Goal) {
    if (!storageLoaded) return;
    setGoals(prev=>prev.some(g=>g.id===goal.id)
      ?prev.map(g=>g.id===goal.id?{...g,status:"ongoing" as const}:g)
      :[goal,...prev]);
  }

  function handleRemovePackGoal(goalId: string) {
    if (!storageLoaded) return;
    handleDelete(goalId);
  }

  function handleEdit(goal: Goal) {
    setDetailGoalId(null);
    setFlexibleCreate(false);
    setEditingGoal(goal);
    setDrawerCadence(goal.cadence);
    setDrawerOpen(true);
  }

  function handleUpdateProgress(id: string, newValue: number) {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const cap = g.noGettingAhead && g.target !== undefined
          ? g.target + (g.backlog ?? 0)
          : Infinity;
        return { ...g, current: Math.min(newValue, cap) };
      }),
    );
  }

  function handleUpdateMilestones(id: string, milestones: Milestone[]) {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, milestones } : g)),
    );
  }

  function applyBinary(goal:Goal,dates:string[],completed:boolean,plannerDate:string) {
    const time=clock.getHours().toString().padStart(2,"0")+":"+clock.getMinutes().toString().padStart(2,"0");
    const result=setBinaryCompletion(goal,dayAssignments,dates,completed,plannerDate,goal.id===FAST_GOAL_ID||(isOnceAWeek(goal)&&plannerDate!==todayIso) ? undefined : time,()=>crypto.randomUUID());
    if(!result){window.alert("This date already has another occurrence. Open the calendar to edit it.");return;}
    setGoals(prev=>prev.map(g=>g.id===goal.id?result.goal:g));
    setDayAssignments(result.assignments);
    saveDayAssignments(storageScope,result.assignments);
  }

  function handleDayAmount(goal: Goal, date: string, amount: number) {
    const time = `${String(clock.getHours()).padStart(2, "0")}:${String(clock.getMinutes()).padStart(2, "0")}`;
    const change = amount - dayAmount(goal, dayAssignments, date);
    const result = setDayAmount(goal, dayAssignments, date, todayIso, amount, time);
    setGoals(prev => {
      const next = prev.map(g => g.id === goal.id ? result.goal : g);
      return goal.parentGoalId ? updateParentProgress(next, goal.parentGoalId, change) : next;
    });
    setDayAssignments(result.rows);
    saveDayAssignments(storageScope, result.rows);
  }

  function handleToggleDate(id:string,isoDate:string) {
    const goal=goals.find(g=>g.id===id);
    if(!goal||goal.type!=="binary")return;
    const completed=!isBinaryOccurrenceComplete(goal,dayAssignments,isoDate);
    const currentDate=getGoalOccurrenceDateForPlannerDate(goal,today,{now:clock,zmanim:todayZmanim});
    if(isoDate>currentDate)return;
    if(completed&&isoDate===currentDate&&(goal.startsAt||goal.expiresAt)){
      if(!todayZmanim){window.alert("Set your location before completing a time-restricted goal.");return;}
      const state=getGoalTimeStateForNow(goal,todayZmanim,true,clock);
      if(state!=="active"&&!window.confirm("This is outside the goal's time window. Record completion anyway?"))return;
    }
    applyBinary(goal,[isoDate],completed,isoDate===currentDate?todayIso:isoDate);
  }

  function handleKillStreakAction(
    goal: Goal,
    action: "forgive" | "backlog" | "track-failure" | "kill-streak" | "start-again" | "false-accusation",
    viewCadence: GoalCadence = activeFilter === "seasonal" ? goal.cadence : activeFilter,
  ) {
    const { start, end } = getPeriodBoundsForCadence(viewCadence);
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== goal.id) return g;
        switch (action) {
          case "forgive":
            return { ...g, onMiss: "ignore" as const, carryover: "drop" as const };
          case "backlog": {
            const rollup = computeRollupProgress(g, start, end, today, dayAssignments);
            const missed = Math.max(0, rollup.elapsed - (g.current ?? 0));
            return { ...g, onMiss: "track" as const, carryover: "backlog" as const, backlog: (g.backlog ?? 0) + missed };
          }
          case "track-failure":
            return { ...g, onMiss: "track" as const, carryover: "drop" as const };
          case "kill-streak":
            return { ...g, status: "killed" as const };
          case "start-again":
            return { ...g, status: "ongoing" as const, startDate: todayIso };
          case "false-accusation":
            return { ...g, current: (g.current ?? 0) + 1 };
          default:
            return g;
        }
      }),
    );
  }

  function handleReviveGoal(id: string) {
    setGoals((prev) => prev.map((g) => g.id === id ? { ...g, status: "ongoing" as const } : g));
  }

  function handleRestartGoal(id: string) {
    setGoals((prev) => prev.map((g) =>
      g.id === id ? { ...g, status: "ongoing" as const, startDate: todayIso } : g,
    ));
  }

  function getRollupProgress(goal: Goal, viewCadence: GoalCadence): RollupProgress {
    return computeCrossperiodProgress(goal, viewCadence, today, dayAssignments);
  }

  function getSeasonalProgress(goal: Goal): RollupProgress {
    if (!goal.startDate || !goal.endDate) return getRollupProgress(goal, goal.cadence);
    const start = parseIsoDate(goal.startDate);
    const endInclusive = parseIsoDate(goal.endDate);
    if (!start || !endInclusive) return getRollupProgress(goal, goal.cadence);
    const end = new Date(endInclusive);
    end.setDate(end.getDate() + 1); // periodEnd is exclusive in computeRollupProgress
    return computeRollupProgress(goal, start, end, today, dayAssignments);
  }

  function fmtEndDate(iso: string) {
    const date = parseIsoDate(iso);
    if (!date) return iso;
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${date.getDate()} ${months[date.getMonth()]}`;
  }

  function toHebrewDateStr(iso: string): string {
    const date = parseIsoDate(iso);
    if (!date) return iso;
    const parts = new HDate(date).renderGematriya(true).trim().split(/\s+/);
    return preferences.hebrewDateIncludeYear ? parts.join(" ") : parts.slice(0, -1).join(" ");
  }

  function fmtDateRange(start: string | undefined, end: string | undefined): string | undefined {
    if (!end) return undefined;
    const engStart = start && start !== end ? fmtEndDate(start) : null;
    const engEnd = fmtEndDate(end);
    const eng = engStart ? `${engStart} – ${engEnd}` : engEnd;

    if (!preferences.showHebrewDatesOnGoals) return eng;

    const hebEnd = toHebrewDateStr(end);
    const heb = start && start !== end ? `${toHebrewDateStr(start)} – ${hebEnd}` : hebEnd;

    if (preferences.hebrewDateFormat === "hebrew") return heb;
    if (preferences.hebrewDateFormat === "both") return `${eng} · ${heb}`;
    return eng;
  }

  const visibleGoals = goals.filter(g=>!g.adhoc && g.status!=="paused" && g.status!=="archived" && g.status!=="killed");
  const activeGoals = visibleGoals.filter(g=>g.status==="ongoing" && (!g.endDate || g.endDate>=todayIso));
  const goalGroups = [...CADENCE_OPTIONS].reverse().map(option=>({
    ...option,
    goals: visibleGoals.filter(g=>option.value==="seasonal" ? !!g.endDate : !g.endDate && (option.value==="one-time" ? g.cadence==="one-time" || g.cadence==="project" : g.cadence===option.value)),
  }));
  function openCreate() {
    setSection("goals");
    setFlexibleCreate(true);
    setDrawerCadence(showAll || activeFilter==="seasonal" ? "daily" : activeFilter);
    setEditingGoal(null);
    setDrawerOpen(true);
  }
  const detailGoal=goals.find(g=>g.id===detailGoalId);
  const fastYear = detailGoal?.id === FAST_GOAL_ID ? fastYearProgress(detailGoal, dayAssignments, today) : null;
  const location=resolveLocation(preferences);
  const todayZmanim=location?computeDayZmanim(today,location,preferences.timeFormat):null;
  function isDueOn(goal: Goal, date: string) {
    const excludedByGoal=new Map([[goal.id,buildExcludedDates(today,endOfWeek(today),goal.excludes?.categories??[],goal.excludes?.individual??[])]]);
    return isGoalApplicableOnDate(goal,date,{mode:"auto",excludedByGoal});
  }
  function dailyStatus(goal:Goal):string|undefined {
    if(goal.cadence!=="daily"||goal.status!=="ongoing"||goal.type!=="binary") return undefined;
    const date=getGoalOccurrenceDateForPlannerDate(goal,today,{now:clock,zmanim:todayZmanim});
    if(isBinaryOccurrenceComplete(goal,dayAssignments,date)) return "Done today";
    if(!isDueOn(goal,date))return "Not scheduled today";
    if((goal.startsAt||goal.expiresAt)&&!todayZmanim)return "Time window · set location";
    const state=getGoalTimeStateForNow(goal,todayZmanim??undefined,true,clock);
    return state==="not-yet"?"Upcoming today":state==="expired"?"Time window ended":"Available now";
  }
  function groupProgress(group: {goals:Goal[]}) {
    const eligible=group.goals.filter(g=>g.status==="ongoing"&&(!g.startDate||g.startDate<=todayIso)&&(!g.endDate||g.endDate>=todayIso)&&!["project","one-time"].includes(g.cadence));
    const progress=eligible.map(g=>{
      if(g.endDate)return getSeasonalProgress(g);
      if(!isOnceAWeek(g))return getRollupProgress(g,g.cadence);
      // Counts the same day as its row, so the two can't disagree.
      const date=currentWeekly(g,today);
      return {total:date?1:0,done:date&&isBinaryOccurrenceComplete(g,dayAssignments,date)?1:0};
    }).filter(p=>p.total>0);
    const done=progress.filter(p=>p.done>=p.total).length;
    return {done,total:progress.length};
  }
  function renderGoal(goal: Goal) {
    const occurrence=getGoalOccurrenceDateForPlannerDate(goal,today,{now:clock,zmanim:todayZmanim});
    if (goal.id === FAST_GOAL_ID) {
      const progress = fastYearProgress(goal, dayAssignments, today);
      return <GoalRow key={goal.id} goal={goal} showMenu
        rollupProgress={progress} doneOverride={progress.done === progress.total}
        detailOverride={progress.year + " · " + progress.done + " of " + progress.total + " fasts recorded"}
        onOpen={() => setDetailGoalId(goal.id)} onDelete={() => handleDelete(goal.id)} />;
    }
    if (isOnceAWeek(goal) && goal.status === "ongoing") {
      const date = currentWeekly(goal, today);
      const done = !!date && isBinaryOccurrenceComplete(goal, dayAssignments, date);
      return <GoalRow key={goal.id} goal={goal} showMenu showStreaks={false} doneOverride={done} occurrenceDate={date}
        detailOverride={!date ? `Every ${goal.activeDays![0]}` : done ? `Done ${dayText(date)}` : date === todayIso ? "Today" : `Not recorded · ${dayText(date)}`}
        onToggleDate={date ? day => handleToggleDate(goal.id, day) : undefined}
        onOpen={() => setDetailGoalId(goal.id)} onEdit={() => handleEdit(goal)} onDelete={() => handleDelete(goal.id)} />;
    }
    const status=dailyStatus(goal);
    const upcoming = !!goal.startDate && goal.startDate>occurrence;
    const actionable = goal.status==="ongoing" && !upcoming && (!goal.endDate || goal.endDate>=occurrence);
    // "Twice a day" is counted right here. Goals with a time window, or for a week or month, still go to the calendar.
    const target = goal.target ?? 1;
    const countToday = actionable && goal.type === "quantified" && goal.cadence === "daily" && !goal.startsAt && !goal.expiresAt && isDueOn(goal, occurrence);
    const doneToday = countToday ? dayAmount(goal, dayAssignments, occurrence) : 0;
    const unit = goal.targetUnit ? " " + goal.targetUnit.toLowerCase() : "";
    return <GoalRow showStreaks={devicePrefs.showStreaks} key={goal.id} goal={goal} showMenu
      rollupProgress={goal.endDate ? getSeasonalProgress(goal) : getRollupProgress(goal,goal.cadence)}
      detailOverride={goal.status!=="ongoing" ? goal.status==="done"?"Completed":"Paused" : upcoming?"Starts "+fmtEndDate(goal.startDate!) : goal.endDate ? fmtDateRange(goal.startDate,goal.endDate) : countToday ? (doneToday>=target ? "Done today" : `${doneToday} of ${target}${unit} today`) : status}
      detailReferenceDate={today}
      dailyBacklogEntries={getDailyBacklogEntries(goal,today)}
      onResolveBacklogDate={actionable ? date=>handleToggleDate(goal.id,date) : undefined}
      onOpen={()=>setDetailGoalId(goal.id)} onEdit={()=>handleEdit(goal)} onDelete={()=>handleDelete(goal.id)}
      occurrenceDate={occurrence}
      doneOverride={goal.type==="binary"&&goal.cadence==="daily"?isBinaryOccurrenceComplete(goal,dayAssignments,occurrence):undefined}
      amount={countToday ? {done:doneToday,target,onChange:n=>handleDayAmount(goal,occurrence,n)} : undefined}
      onLog={actionable&&goal.type==="quantified"&&!countToday?()=>window.location.assign("/planner?view=day&date="+todayIso):undefined}
      onToggleDate={actionable&&goal.type==="binary"&&goal.cadence==="daily"&&status!=="Not scheduled today"?date=>handleToggleDate(goal.id,date):undefined}
      onKillStreakAction={action=>handleKillStreakAction(goal,action,goal.cadence)}
    />;
  }
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h1 className="text-xl font-bold tracking-tight text-text md:text-2xl">Goals</h1><p className="mt-0.5 text-xs text-text-muted">{storageLoaded ? activeGoals.length+" active goals" : "Loading your goals…"}</p></div>
          <div className="flex items-center gap-2"><button type="button" disabled={!serverHydrated||!!syncError} onClick={()=>setManage("")} className="flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm font-semibold disabled:opacity-50"><SlidersHorizontal className="hidden min-[375px]:block" size={16} aria-hidden/>Manage</button><button type="button" onClick={()=>setPacksDrawerOpen(true)} className="flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-2.5 text-sm font-semibold text-brand"><Compass className="h-4 w-4"/> Discover</button>{section==="goals"&&<button type="button" onClick={openCreate} className="hidden min-h-11 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-onBrand md:flex"><Plus className="h-4 w-4"/> New goal</button>}</div>
        </div>
      </div>
      <PageBar className="-mx-4 px-4 py-1.5 md:mx-0 md:p-0">
        <SegmentedTabs value={section} onValueChange={next=>{if(next!==section)window.scrollTo({top:0});setSection(next);}} options={[{value:"goals",label:"My goals"},{value:"progress",label:"Progress"}]} size="sm" className="grid w-full grid-cols-2 md:max-w-md"/>
      </PageBar>
      <SyncPausedBanner syncError={syncError} review={review} resolve={resolve} retrySync={retrySync}/>
      {manage!==null&&serverHydrated&&!syncError&&<ManageGoals scope={storageScope} state={state} today={todayIso} focus={manage} apply={apply} close={()=>setManage(null)} open={g=>{setManage(null);setDetailGoalId(g.id);}}/>}
      {section==="progress" && <div><MobileGoalsProgress showStreaks={devicePrefs.showStreaks} goals={goals} assignments={dayAssignments} loaded={storageLoaded} preferences={preferences} storageScope={storageScope} onOpenGoal={setDetailGoalId} /></div>}
      {section==="goals" && <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-text">{showAll?"All commitments":"Commitments"}</h2>
        <label className="flex min-w-0 items-center gap-2 text-xs font-semibold text-text-muted">Show
          <select aria-label="Filter goals by timeframe" value={showAll?"all":activeFilter} onChange={e=>{if(e.target.value==="all")setShowAll(true);else{setShowAll(false);setActiveFilter(e.target.value as ActiveFilter);}}} className="min-h-11 min-w-0 rounded-lg border border-line bg-surface px-2 text-xs font-semibold text-text md:text-sm">
            <option value="all">All goals</option>{goalGroups.map(g=><option key={g.value} value={g.value}>{g.label} ({g.goals.length})</option>)}
          </select>
        </label>
      </div>
      {showAll && <div className="space-y-2">
        {!storageLoaded ? <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-text-muted">Loading your goals…</p> : goalGroups.every(g=>g.goals.length===0) ? <div className="rounded-2xl border border-line bg-surface p-4"><h2 className="text-base font-semibold">Start with one goal</h2><p className="mt-1 text-sm text-text-muted">Create a commitment or discover a Jewish routine to add to your calendar.</p><button type="button" onClick={openCreate} className="mt-4 min-h-12 rounded-lg bg-brand px-4 text-sm font-semibold text-onBrand">Add your first goal</button></div> : goalGroups.filter(g=>g.goals.length>0).map(group=><section key={group.value} className="rounded-2xl border border-line bg-surface px-3 py-1">
          <button type="button" aria-expanded={!collapsedGroups[group.value]} onClick={()=>setCollapsedGroups(prev=>({...prev,[group.value]:!prev[group.value]}))} className="flex min-h-11 w-full items-center gap-2 text-left"><span className="flex-1 text-sm font-bold text-text">{group.label}</span><span className="text-xs text-text-muted">{groupProgress(group).total>0?groupProgress(group).done+"/"+groupProgress(group).total+" met":group.goals.length+" goals"}</span><ChevronDown className={cn("h-4 w-4 text-text-muted",!collapsedGroups[group.value]&&"rotate-180")}/></button>
          {devicePrefs.showGroupProgress&&groupProgress(group).total>0&&<div className="mb-2 h-1 overflow-hidden rounded-full bg-track beseder-goal-progress-track"><div className="h-full rounded-full bg-success" style={{width:100*groupProgress(group).done/groupProgress(group).total+"%"}}/></div>}
          {!collapsedGroups[group.value]&&<div className="border-t border-line/60">{group.value==="one-time"?<div className="py-2"><ProjectGoalsView directGoals={group.goals} goals={goals} handleUpdateProgress={handleUpdateProgress} handleUpdateMilestones={handleUpdateMilestones} handleSave={handleSave} handleEdit={handleEdit} handleDelete={handleDelete}/></div>:<div className="divide-y divide-line/60">{group.goals.map(renderGoal)}</div>}</div>}
        </section>)}
        {goals.some(g=>g.status==="killed")&&<p className="px-2 text-xs text-text-muted">Ended goals are available by choosing their timeframe.</p>}
      </div>}
      {!showAll && <div>
      <Card className="min-w-0 rounded-2xl p-3 md:p-6">
        {/* Direct goals */}
        <div>
          {activeFilter === "one-time" ? (
            <ProjectGoalsView
              directGoals={directGoals}
              goals={goals}
              handleUpdateProgress={handleUpdateProgress}
              handleUpdateMilestones={handleUpdateMilestones}
              handleSave={handleSave}
              handleEdit={handleEdit}
              handleDelete={handleDelete}
            />
          ) : activeFilter === "seasonal" ? (() => {
            const liveGoals = directGoals.filter((g) => !g.startDate || g.startDate <= todayIso);
            const upcomingGoals = directGoals
              .filter((g) => g.startDate && g.startDate > todayIso)
              .sort((a, b) => (a.startDate! < b.startDate! ? -1 : 1));
            const dateRange = (g: Goal) => fmtDateRange(g.startDate, g.endDate);
            return liveGoals.length === 0 && upcomingGoals.length === 0 ? (
              <p className="py-6 text-center text-sm text-text-subtle">No active seasonal goals.</p>
            ) : (
              <>
                {liveGoals.length > 0 && (
                  <>
                    <h3 className="mb-1 text-base font-semibold text-text">Seasonal goals</h3>
                    <div className="divide-y divide-line/40">
                      {liveGoals.map(renderGoal)}
                    </div>
                  </>
                )}
                {upcomingGoals.length > 0 && (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => setUpcomingExpanded((v) => !v)}
                      className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-text-muted hover:text-text transition-colors"
                    >
                      <svg
                        width="12" height="12" viewBox="0 0 12 12" fill="none"
                        className={`transition-transform duration-150 ${upcomingExpanded ? "rotate-90" : ""}`}
                      >
                        <path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      Upcoming ({upcomingGoals.length})
                    </button>
                    {upcomingExpanded && (
                      <div className="mt-2 divide-y divide-line/40">
                        {upcomingGoals.map((goal) => (
                          <GoalRow showStreaks={devicePrefs.showStreaks}
                            key={goal.id}
                            goal={goal}
                            showMenu
                            detailOverride={dateRange(goal)}
                            onDelete={() => handleDelete(goal.id)}
                            onOpen={() => setDetailGoalId(goal.id)}
                            onEdit={() => handleEdit(goal)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            );
          })()
          : directGoals.length > 0 ? (
            <>
              <h3 className="mb-1 text-base font-semibold text-text">
                {CADENCE_CONFIG[activeFilter as GoalCadence].label} goals
              </h3>
              <div className="divide-y divide-line/40">
                {directGoals.map(renderGoal)}
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-sm text-text-subtle">
              No {CADENCE_CONFIG[activeFilter as GoalCadence].label.toLowerCase()} goals yet.
            </p>
          )}
        </div>

        {/* Roll-up sections (computed from lower-cadence goals) */}
        {rollupCadences.map((cadence: GoalCadence) => {
          const rollupGoals = goals.filter((g) => g.cadence === cadence && !g.endDate && g.status!=="archived" && g.status!=="paused");
          if (rollupGoals.length === 0) return null;
          const isExpanded = expandedRollups[cadence] ?? false;
          const sectionId = `rollup-${activeFilter}-${cadence}`;
          const countLabel = `${rollupGoals.length} ${rollupGoals.length === 1 ? "goal" : "goals"}`;
          return (
            <div
              key={cadence}
              className="mt-4 overflow-hidden rounded-2xl border border-line/70 bg-surfaceMuted/45"
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls={sectionId}
                onClick={() => toggleRollupSection(cadence)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-surface/60"
              >
                <span className="min-w-0">
                  <span className="block border-l-2 border-info/30 pl-2 text-xs font-semibold uppercase tracking-[0.22em] text-info">
                    From {CADENCE_CONFIG[cadence].label} Goals
                  </span>
                  <span className="mt-1 block pl-2 text-xs font-medium text-text-subtle">
                    {countLabel} roll up into this view
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-text-muted shadow-soft">
                  {isExpanded ? "Hide" : "Show"}
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                </span>
              </button>
              {isExpanded ? (
                <div id={sectionId} className="divide-y divide-line/50 border-t border-line/60 px-4 pb-2">
                  {rollupGoals.map((goal) => (
                    <GoalRow showStreaks={devicePrefs.showStreaks}
                      key={goal.id}
                      goal={goal}
                      showMenu={false}
                      rollupProgress={getRollupProgress(goal, activeFilter as GoalCadence)}
                      dailyBacklogEntries={getDailyBacklogEntries(goal, today)}
                      onResolveBacklogDate={(isoDate) => handleToggleDate(goal.id, isoDate)}
                      detailReferenceDate={today}
                      detailOverride={
                        goal.cadence !== "daily" && goal.type === "quantified" && goal.target
                          ? `${goal.target}${goal.targetUnit ? ` ${goal.targetUnit}` : ""}/${CADENCE_CONFIG[goal.cadence].short}`
                          : undefined
                      }
                    />
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Killed goals section */}
        {(() => {
          const killedGoals = goals.filter((g) => g.status === "killed" && (
            activeFilter === "seasonal" ? !!g.endDate : g.cadence === (activeFilter as GoalCadence)
          ));
          if (killedGoals.length === 0) return null;
          return (
            <div className="mt-5 rounded-2xl border border-accent/30 bg-accent-soft/40 p-4">
              <h4 className="mb-3 text-sm font-semibold text-accent">Ended ({killedGoals.length})</h4>
              <div className="space-y-2">
                {killedGoals.map((goal) => (
                  <div key={goal.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-surface px-3 py-2.5 shadow-soft">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">{goal.title}</p>
                      <p className="text-xs text-text-subtle">Streak ended</p>
                    </div>
                    <div className="flex shrink-0 gap-1.5">
                      <button type="button" onClick={() => handleReviveGoal(goal.id)}
                        className="rounded-lg border border-brand/30 bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-brand/15"
                        title="I actually did it — restore the streak"
                      >
                        Revive
                      </button>
                      <button type="button" onClick={() => handleRestartGoal(goal.id)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-text-muted transition hover:border-brand/30 hover:text-text"
                        title="Start fresh from today"
                      >
                        Restart
                      </button>
                      <button type="button" onClick={() => handleDelete(goal.id)}
                        className="rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-text-subtle transition hover:border-destructive-line hover:text-destructive"
                      >
                        Archive
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </Card>
      </div>}
      </div>}
      {section==="goals"&&!drawerOpen&&!packsDrawerOpen&&!detailGoal&&<AddButton label="New goal" onClick={openCreate}/>}

      {fastYear && detailGoal ? (
        <Drawer open title="Fast Days" footer={<button className="min-h-12 w-full rounded-lg border border-line font-semibold disabled:opacity-50" disabled={!serverHydrated || !!syncError} onClick={()=>{setManage(detailGoal.id);setDetailGoalId(null);}}>Manage fast tracking</button>} subtitle={"Hebrew year "+fastYear.year} onClose={() => setDetailGoalId(null)}>
          <div className="space-y-3">
            <p className="text-lg font-semibold text-text">{fastYear.done} of {fastYear.total} fasts recorded{fastYear.total ? " · "+Math.round(100*fastYear.done/fastYear.total)+"%" : ""}</p>
            <div className="flex gap-1.5" aria-hidden="true">
              {fastYear.days.map(day => <span key={day.date} className={"h-2 flex-1 rounded-full " + (day.done ? "bg-progress" : "bg-line")} />)}
            </div>
            <p className="text-sm text-text-muted">Check off each fast you observed. Upcoming dates unlock on the day.</p>
            <div className="divide-y divide-line rounded-2xl border border-line px-3">
              {fastYear.days.map(day => (
                <label key={day.date} className={"flex min-h-14 items-center gap-3 py-2 text-sm "+(day.done?"text-success":day.date>todayIso?"text-text-muted":"text-text")}>
                  <input type="checkbox" checked={day.done} disabled={day.date > todayIso}
                    onChange={() => handleToggleDate(detailGoal.id, day.date)}
                    className="h-5 w-5 shrink-0 accent-success" />
                  <span className="min-w-0 flex-1 font-semibold">{day.name}</span>
                  <time dateTime={day.date} className="shrink-0 text-xs text-text-muted">
                    {new Date(day.date + "T12:00:00").toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric"})}
                  </time>
                </label>
              ))}
            </div>
          </div>
        </Drawer>
      ) : detailGoal&&<GoalDetails
        key={detailGoal.id}
        goal={detailGoal}
        assignments={dayAssignments}
        today={today}
        checklistDate={getGoalOccurrenceDateForPlannerDate(detailGoal,today,{now:clock,zmanim:todayZmanim})}
        showStreaks={devicePrefs.showStreaks}
        canManage={serverHydrated && !syncError}
        onStatus={status=>{
          if(serverHydrated && !syncError) setGoals(prev=>prev.map(g=>g.id===detailGoal.id?{...g,status}:g));
        }}
        onSave={saveRecord}
        onManage={()=>{setManage(detailGoal.id);setDetailGoalId(null);}}
        onClose={()=>setDetailGoalId(null)}
        onEdit={()=>handleEdit(detailGoal)}
      />}
      {/* New / edit goal drawer */}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={drawerTitle}>
        <NewGoalForm
          key={editingGoal?.id ?? `new-${drawerCadence}`}
          defaultCadence={drawerCadence}
          existingGoal={editingGoal ?? undefined}
          onSave={handleSave}
          onClose={() => setDrawerOpen(false)}
          allowCadenceChange={!editingGoal && (flexibleCreate || activeFilter === "seasonal")}
        />
      </Drawer>

      {/* Add goals modal */}
      <AddGoalsModal
        browseOnly
        title="Discover"
        description="Build your Jewish routine"
        open={packsDrawerOpen}
        onClose={() => setPacksDrawerOpen(false)}
        goals={goals.filter(g=>g.status!=="archived"&&g.status!=="paused")}
        gender={preferences.gender}
        today={today}
        onAddGoal={handleAddPackGoal}
        onRemoveGoal={handleRemovePackGoal}
        onEdit={(goal) => {
          setPacksDrawerOpen(false);
          handleEdit(goal);
        }}
        updatePreference={updatePreference}
        setGoals={next=>setGoals(prev=>[...next,...prev.filter(g=>!next.some(n=>n.id===g.id))])}
      />
    </>
  );
}

