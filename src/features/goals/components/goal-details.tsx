"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Pencil, Check, Flame } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { addDays, toIsoDate } from "@/lib/date";
import { computeCurrentStreak } from "@/features/goals/lib/goal-progress";
import { buildGoalHistory } from "@/features/goals/lib/goal-history";
import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";

const labels: Record<string,string> = {daily:"Daily",weekly:"Weekly",monthly:"Monthly",yearly:"Yearly",seasonal:"Seasonal",project:"Project","one-time":"One-time"};
export function GoalDetails({goal,assignments,today,onClose,onEdit}:{goal:Goal;assignments:DayAssignment[];today:Date;onClose:()=>void;onEdit:()=>void}) {
  const history=useMemo(()=>buildGoalHistory(goal,assignments,today),[goal,assignments,today]);
  const streak=goal.cadence==="daily"&&goal.type==="binary"?computeCurrentStreak(goal,today):null;
  const settings=[
    ["Frequency",labels[goal.cadence]],
    ["Tracking",goal.type==="binary"?"Done / not done":(goal.target??"—")+" "+(goal.targetUnit??"units")],
    ["Active days",goal.activeDays?.length?goal.activeDays.join(", "):"Flexible / all applicable days"],
    ["Calendar",goal.dayModel==="jewish"?"Jewish day":"Civil day"],
    ["Time window",goal.startsAt||goal.expiresAt?(goal.startsAt??"Any time")+" – "+(goal.expiresAt??"No end"):"Any time"],
    ["Starts",goal.startDate??"Not specified"],
    ["Ends",goal.endDate??goal.dueDate??(goal.endAfterPeriods?"After "+goal.endAfterPeriods+" periods":"Ongoing")],
    ["Status",goal.status==="ongoing"?"Active":goal.status],
  ];
  return <Drawer open onClose={onClose} title={goal.title} subtitle="Goal details" footer={<button type="button" onClick={onEdit} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white"><Pencil className="h-4 w-4"/>Edit goal</button>}>
    <div className="space-y-3">
      {goal.description&&<p className="text-sm text-text-muted">{goal.description}</p>}
      <div className="grid grid-cols-2 gap-2">
        <section className="rounded-xl border border-line bg-white p-3"><p className="text-xs text-text-muted">Recorded days · last 28</p><p className="mt-1 text-2xl font-bold tabular-nums">{history.completedDays}</p></section>
        <section className="rounded-xl border border-line bg-white p-3"><p className="text-xs text-text-muted">{streak!==null?"Current streak":"Goal status"}</p><p className="mt-1 flex items-center gap-1 text-xl font-bold">{streak!==null?<><Flame className="h-4 w-4 text-orange-500"/>{streak}d</>:goal.status==="ongoing"?"Active":goal.status}</p></section>
      </div>
      <section className="rounded-xl border border-line bg-white p-3">
        <h3 className="text-sm font-semibold">Activity history</h3>
        <p className="mt-1 text-xs text-text-muted">{addDays(today,-27).toLocaleDateString("en-US",{month:"short",day:"numeric"})} – {today.toLocaleDateString("en-US",{month:"short",day:"numeric"})}</p>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {history.days.map(day=><Link key={day.date} href={"/planner?view=day&date="+day.date} aria-label={day.date+": "+(day.completed?"Recorded completion":"No recorded completion")} className={"flex min-h-10 flex-col items-center justify-center rounded-md border text-xs "+(day.completed?"border-emerald-200 bg-emerald-50 text-emerald-700":"border-line bg-slate-50 text-text-muted")}><span>{Number(day.date.slice(-2))}</span>{day.completed&&<Check className="h-3 w-3"/>}</Link>)}
        </div>
        <p className="mt-2 text-xs leading-snug text-text-muted">Green shows recorded completions. Blank days may be unscheduled, exempt or incomplete. Tap a date to open the calendar.</p>
        {history.futureDates.length>0&&<p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Future-dated completion records: {history.futureDates.join(", ")}. These are excluded from this history; no records were changed.</p>}
      </section>
      <section className="rounded-xl border border-line bg-white px-3 py-2"><h3 className="py-2 text-sm font-semibold">Goal settings</h3><dl className="divide-y divide-line/60">{settings.map(([key,value])=><div key={key} className="flex items-start justify-between gap-3 py-2 text-sm"><dt className="shrink-0 text-text-muted">{key}</dt><dd className="min-w-0 break-words text-right font-medium">{value}</dd></div>)}</dl></section>
      <Link href={"/planner?view=day&date="+toIsoDate(today)} className="flex min-h-11 items-center text-sm font-semibold text-brand">Open today's calendar →</Link>
    </div>
  </Drawer>;
}
