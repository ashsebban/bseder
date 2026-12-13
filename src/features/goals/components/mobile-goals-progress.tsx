"use client";
import { useEffect,useState,useMemo } from "react";
import Link from "next/link";
import { Flame, ChevronDown } from "lucide-react";
import { buildWeeklyGoalsSummary } from "@/features/goals/lib/weekly-summary";
import { buildOnTrackSummary } from "@/features/goals/lib/on-track-summary";
import { buildExcludedDates, computeActiveGoalStreaks } from "@/features/goals/lib/goal-progress";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { addDays,startOfDay,startOfWeek } from "@/lib/date";
import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import type { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import { CatchUpWidget,AtRiskWidget } from "@/features/goals/components/catch-up-widget";

type Props={goals:Goal[];assignments:DayAssignment[];loaded:boolean;preferences:ReturnType<typeof useCalendarPreferences>["preferences"];storageScope:string};
export function MobileGoalsProgress({goals,assignments,loaded,preferences,storageScope}:Props){
 const [now,setNow]=useState(()=>new Date());
 const [details,setDetails]=useState(false);
 useEffect(()=>{const id=window.setInterval(()=>setNow(new Date()),60_000);return()=>window.clearInterval(id);},[]);
 const data=useMemo(()=>{
  const today=startOfDay(now);
  const start=startOfWeek(today,preferences.weekStartsOn);
  const end=addDays(start,6);
  const excludedByGoal=new Map<string,Set<string>>();
  for(const goal of goals){if(goal.excludes?.categories?.length||goal.excludes?.individual?.length)excludedByGoal.set(goal.id,buildExcludedDates(start,end,goal.excludes?.categories??[],goal.excludes?.individual??[]));}
  const location=resolveLocation(preferences);
  const todayZmanim=location?computeDayZmanim(today,location,preferences.timeFormat):null;
  const args={goals,assignments,today,now,todayZmanim,weekStartsOn:preferences.weekStartsOn,excludedByGoal};
  return {week:buildWeeklyGoalsSummary(args),pace:buildOnTrackSummary(args),streaks:computeActiveGoalStreaks(goals,today)};
 },[goals,assignments,preferences,now]);
 const {week,pace,streaks}=data;
 const attention=pace.items.filter(item=>item.status!=="on-track");
 if(!loaded)return <p className="rounded-xl border border-line bg-white p-4 text-sm text-text-muted">Loading progress…</p>;
 return <div className="space-y-2 pb-12">
  <section className="rounded-xl border border-line bg-white p-3">
   <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold">This week</h2><span className="text-xs text-text-muted">{week.label}</span></div>
   {week.total>0?<><p className="mt-3 text-2xl font-bold tabular-nums">{week.completed}<span className="ml-1 text-sm font-medium text-text-muted">/ {week.total} completed</span></p>
   <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100"><span className="bg-success" style={{width:100*week.completed/week.total+"%"}}/><span className="bg-red-400" style={{width:100*week.missed/week.total+"%"}}/></div>
   <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span className="text-success">{week.completed} done</span><span className="text-red-600">{week.missed} missed</span><span className="text-text-muted">{week.remaining} remaining</span></div></>:<p className="mt-2 text-sm text-text-muted">No scheduled goal occurrences this week.</p>}
   <Link href="/planner?view=day" className="mt-2 flex min-h-11 items-center text-xs font-semibold text-brand">Open today's calendar →</Link>
  </section>
  <section className="rounded-xl border border-line bg-white p-3"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Goal pace</h2><span className="text-xs text-text-muted">{pace.onTrack}/{pace.total} on track</span></div>
   {attention.length===0?<p className="mt-2 text-sm text-text-muted">{pace.total?"No goals need attention right now.":"No active goals to assess yet."}</p>:<div className="mt-1 divide-y divide-line/60">{attention.map(item=><div key={item.goalId} className="py-2"><p className="text-sm font-semibold">{item.title}</p><p className="mt-0.5 text-xs text-text-muted">{item.reason}</p></div>)}</div>}
  </section>
  <section className="rounded-xl border border-line bg-white p-3"><h2 className="flex items-center gap-1.5 text-sm font-bold"><Flame className="h-4 w-4 text-orange-500"/>Current streaks</h2>{streaks.length?<div className="mt-1 divide-y divide-line/60">{streaks.map(streak=><div key={streak.goalId} className="flex items-center justify-between gap-2 py-2"><span className="min-w-0 break-words text-sm font-medium">{streak.title}</span><span className="shrink-0 text-sm font-semibold tabular-nums text-orange-600">{streak.currentStreak}d</span></div>)}</div>:<p className="mt-2 text-sm text-text-muted">Your streaks will appear as you complete daily goals.</p>}</section>
  <button type="button" onClick={()=>setDetails(v=>!v)} aria-expanded={details} className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-white px-3 text-sm font-semibold">Catch-up & upcoming deadlines<ChevronDown className={"h-4 w-4 "+(details?"rotate-180":"")}/></button>
  {details&&<div className="space-y-2"><CatchUpWidget storageScope={storageScope}/><AtRiskWidget storageScope={storageScope}/></div>}
 </div>;
}
