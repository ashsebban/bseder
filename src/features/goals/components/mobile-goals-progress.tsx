"use client";
import { useEffect,useState,useMemo } from "react";
import Link from "next/link";
import { Flame, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { buildWeeklyGoalsSummary } from "@/features/goals/lib/weekly-summary";
import { buildOnTrackSummary } from "@/features/goals/lib/on-track-summary";
import { buildExcludedDates, computeActiveGoalStreaks } from "@/features/goals/lib/goal-progress";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { computeDayZmanim } from "@/features/calendar/lib/zmanim";
import { addDays,startOfDay,startOfWeek,toIsoDate } from "@/lib/date";
import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";
import type { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import { CatchUpWidget,AtRiskWidget } from "@/features/goals/components/catch-up-widget";

type Props={showStreaks?:boolean;goals:Goal[];assignments:DayAssignment[];loaded:boolean;preferences:ReturnType<typeof useCalendarPreferences>["preferences"];storageScope:string;onOpenGoal:(id:string)=>void};
export function MobileGoalsProgress({showStreaks=true,goals,assignments,loaded,preferences,storageScope,onOpenGoal}:Props){
 const [now,setNow]=useState(()=>new Date());
 const [details,setDetails]=useState(false);
 const [weekOffset,setWeekOffset]=useState(0);
 useEffect(()=>{const id=window.setInterval(()=>setNow(new Date()),60_000);return()=>window.clearInterval(id);},[]);
 const data=useMemo(()=>{
  const today=startOfDay(now);
  const weekOf=addDays(today,weekOffset*7);
  const start=startOfWeek(weekOf,preferences.weekStartsOn);
  const end=addDays(start,6);
  function exclusionsFor(from:Date,to:Date) {
    const result=new Map<string,Set<string>>();
    for(const goal of goals){if(goal.excludes?.categories?.length||goal.excludes?.individual?.length)result.set(goal.id,buildExcludedDates(from,to,goal.excludes?.categories??[],goal.excludes?.individual??[]));}
    return result;
  }
  const excludedByGoal=exclusionsFor(start,end);
  const currentStart=startOfWeek(today,preferences.weekStartsOn);
  const currentExclusions=weekOffset===0?excludedByGoal:exclusionsFor(currentStart,addDays(currentStart,6));
  const location=resolveLocation(preferences);
  const todayZmanim=location?computeDayZmanim(today,location,preferences.timeFormat):null;
  const args={goals,assignments,today,now,todayZmanim,weekStartsOn:preferences.weekStartsOn,excludedByGoal};
  return {week:buildWeeklyGoalsSummary({...args,weekOf}),pace:buildOnTrackSummary({...args,excludedByGoal:currentExclusions}),streaks:computeActiveGoalStreaks(goals,today)};
 },[goals,assignments,preferences,now,weekOffset]);
 const {week,pace,streaks}=data;
 const todayIso=toIsoDate(now);
 const attention=pace.items.filter(item=>item.status!=="on-track");
 if(!loaded)return <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-text-muted">Loading progress…</p>;
 return <div className="grid gap-2 pb-6 md:grid-cols-2">
  <section className="theme-week-card rounded-2xl border border-line bg-surface p-3 md:col-span-2 md:p-5">
   <div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">{weekOffset===0?"This week":"Past week"}</h2><div className="flex items-center gap-1"><button type="button" aria-label="Previous week" onClick={()=>setWeekOffset(v=>v-1)} className="flex h-11 w-11 items-center justify-center text-brand"><ChevronLeft className="h-4 w-4"/></button><span className="text-xs text-text-muted">{week.label}</span><button type="button" aria-label="Next week" disabled={weekOffset===0} onClick={()=>setWeekOffset(v=>Math.min(0,v+1))} className="flex h-11 w-11 items-center justify-center text-brand disabled:opacity-30"><ChevronRight className="h-4 w-4"/></button></div></div>
   {week.total>0?<><div className="theme-progress-hero mt-2 flex items-center justify-between gap-3 rounded-lg p-3"><div><p className="text-3xl font-semibold tabular-nums">{week.completed}<span className="theme-progress-label ml-1 text-base font-medium text-text-muted">/ {week.total}</span></p><p className="theme-progress-label text-xs text-text-muted">Completed so far</p></div><svg viewBox="0 0 70 70" className="h-[66px] w-[66px] shrink-0" aria-label={Math.round(week.completionRate*100)+" percent complete"}><circle cx="35" cy="35" r="28" fill="none" stroke="currentColor" opacity=".25" strokeWidth="6"/><circle cx="35" cy="35" r="28" fill="none" className="stroke-progress-ring" strokeWidth="6" strokeLinecap="round" strokeDasharray={2*Math.PI*28} strokeDashoffset={2*Math.PI*28*(1-week.completionRate)} transform="rotate(-90 35 35)"/><text x="35" y="39" textAnchor="middle" fill="currentColor" className="text-sm font-semibold">{Math.round(week.completionRate*100)}%</text></svg></div>
   <div className="beseder-species-progress" aria-hidden="true" style={{"--species-percent":`${Math.max(0,Math.min(100,week.completionRate*100))}%`} as React.CSSProperties}/>
   <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span className="text-success">{week.completed} done</span><span className="text-destructive-strong">{week.missed} missed</span><span className="text-text-muted">{week.remaining} remaining</span></div></>:<p className="mt-2 text-sm text-text-muted">No scheduled goal occurrences this week.</p>}
   <div className="mt-4 grid grid-cols-7 gap-1.5 md:gap-3">{week.days.map(day=><Link key={day.date} href={"/planner?view=day&date="+day.date} className="min-w-0 text-center rounded-md focus-visible:ring-2 focus-visible:ring-brand" aria-label={day.date+": "+day.completed+" of "+day.total+" completed"}><p className={"text-xs "+(day.date===todayIso?"font-bold text-brand":"text-text-muted")}>{new Date(day.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short"})}</p><div className={"theme-week-day-column mt-1 flex h-12 flex-col justify-end overflow-hidden rounded-md border md:h-20 "+(day.date===todayIso?"border-brand bg-brand-soft":day.date>todayIso?"border-dashed border-line bg-surface":"border-transparent bg-surfaceMuted")} aria-label={`${day.completed} of ${day.total} completed`}><span className="theme-week-missed" style={{height:(day.total?100*day.missed/day.total:0)+"%"}}/><span className="bg-success" style={{height:(day.total?100*day.completed/day.total:0)+"%"}}/></div><p className="mt-1 text-[11px] tabular-nums text-text-muted">{day.total?(day.date>todayIso&&day.completed===0?"–":`${day.completed}/${day.total}`):"–"}</p></Link>)}</div><p className="mt-2 text-xs text-text-muted">Done · Missed · Upcoming (dashed). Tap a day to review.</p>{week.futureCompletionDates.length>0&&<details className="mt-2 rounded-lg bg-warning-soft px-2 py-1 text-xs text-warning"><summary className="cursor-pointer py-1">Future-dated records not counted · Review</summary><div className="flex flex-wrap gap-2 py-1">{week.futureCompletionDates.map(date=><Link key={date} href={"/planner?view=day&date="+date} className="font-semibold underline">{new Date(date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</Link>)}</div><p className="pb-1">Your saved records are unchanged.</p></details>}{weekOffset!==0&&<p className="mt-2 text-xs text-text-muted">Past weeks reflect currently retained goals and records, not a frozen historical report.</p>}
   <Link href={"/planner?view=day&date="+todayIso} className="mt-2 flex min-h-11 items-center text-xs font-semibold text-brand">Open today's calendar →</Link>
  </section>
  <section className="rounded-2xl border border-line bg-surface p-3"><div className="flex items-center justify-between gap-2"><h2 className="text-base font-semibold">{attention.length?"Needs attention":"Goal pace today"}</h2><span className="text-xs text-text-muted">{pace.onTrack}/{pace.total} on track</span></div>
   {attention.length===0?<p className="mt-2 text-sm text-text-muted">{pace.total?"No goals need attention right now.":"No active goals to assess yet."}</p>:<div className="mt-1 divide-y divide-line/60">{attention.map(item=><button type="button" key={item.goalId} onClick={()=>onOpenGoal(item.goalId)} className="flex min-h-11 w-full items-center gap-2 py-2 text-left"><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{item.title}</span><span className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted"><span className="h-2 w-2 shrink-0 rounded-full bg-warning" aria-hidden="true"/>{item.reason}</span></span><ChevronRight className="h-4 w-4 text-brand"/></button>)}</div>}
  </section>
  {showStreaks&&<section className="rounded-2xl border border-line bg-surface p-3"><h2 className="flex items-center gap-1.5 text-base font-semibold"><Flame className="h-4 w-4 text-accent"/>Current streaks</h2>{streaks.length?<div className="mt-1 divide-y divide-line/60">{streaks.map(streak=><button type="button" onClick={()=>onOpenGoal(streak.goalId)} key={streak.goalId} className="flex w-full min-h-11 items-center justify-between gap-2 py-2 text-left"><span className="min-w-0 break-words text-sm font-medium">{streak.title}</span><span className="shrink-0 text-sm font-semibold tabular-nums text-accent">{streak.currentStreak}d</span></button>)}</div>:<p className="mt-2 text-sm text-text-muted">Your streaks will appear as you complete daily goals.</p>}</section>}
  <button type="button" onClick={()=>setDetails(v=>!v)} aria-expanded={details} className="flex min-h-11 w-full items-center justify-between rounded-lg border border-line bg-surface px-3 text-sm font-semibold md:col-span-2">Catch-up & upcoming deadlines<ChevronDown className={"h-4 w-4 "+(details?"rotate-180":"")}/></button>
  {details&&<div className="space-y-2 md:col-span-2 md:grid md:grid-cols-2 md:gap-3 md:space-y-0"><CatchUpWidget storageScope={storageScope}/><AtRiskWidget storageScope={storageScope}/></div>}
 </div>;
}
