import { addDays, toIsoDate } from "../../../lib/date";
import { getAssignmentOccurrenceDate } from "../../calendar/lib/goal-day";
import type { Goal } from "../types/goal";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";

/** Retained completion records only: do not infer failures from absent rows. */
export function buildGoalHistory(goal: Goal, assignments: DayAssignment[], today: Date) {
  const todayIso=toIsoDate(today);
  const recorded=new Set(goal.completedDates??[]);
  const groups=new Map<string,DayAssignment[]>();
  for(const a of assignments) {
    if(a.goalId!==goal.id || a.skipped || a.disabled || (a.generated&&!a.completed&&!a.scheduledTime)) continue;
    const date=getAssignmentOccurrenceDate(a);
    const group=groups.get(date)??[];
    group.push(a);
    groups.set(date,group);
  }
  for(const [date,group] of groups) {
    if(group.every(a=>a.completed)) recorded.add(date);
    else if(goal.type==="quantified") recorded.delete(date);
  }
  const days=Array.from({length:28},(_,i)=>{
    const date=toIsoDate(addDays(today,i-27));
    return {date,completed:recorded.has(date)};
  });
  return {days,completedDays:days.filter(d=>d.completed).length,futureDates:[...recorded].filter(date=>date>todayIso).sort()};
}
