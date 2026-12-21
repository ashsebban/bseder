import type { Goal } from "../types/goal";
import type { DayAssignment } from "../../planner/lib/day-assignment-store";
import { getAssignmentOccurrenceDate } from "../../calendar/lib/goal-day";
import { computePeriodKey } from "../../planner/lib/period-key";

export function isBinaryOccurrenceComplete(goal:Goal,assignments:DayAssignment[],date:string) {
  return !!goal.completedDates?.includes(date)||assignments.some(a=>a.goalId===goal.id&&!a.skipped&&a.completed&&getAssignmentOccurrenceDate(a)===date);
}

/** Update durable assignment rows as well as the compatibility date cache. */
export function setBinaryCompletion(goal:Goal,assignments:DayAssignment[],dates:string[],completed:boolean,plannerDate:string,time:string | undefined,newId:()=>string) {
  const affected=new Set(dates);
  const matching=assignments.filter(a=>a.goalId===goal.id&&!a.skipped&&affected.has(getAssignmentOccurrenceDate(a)));
  if(completed&&dates.length!==1)throw new Error("Complete one occurrence at a time");
  if(completed&&!matching.length&&assignments.some(a=>a.goalId===goal.id&&a.date===plannerDate))return null;
  const matchingIds=new Set(matching.map(a=>a.id));
  const isVirtual=(a:DayAssignment)=>a.generated||a.id.startsWith("generated:")||a.id.startsWith("virtual:");
  const persistedDates=new Set(matching.filter(a=>!isVirtual(a)).map(a=>a.date));
  const chosenVirtualDates=new Set<string>();
  // Keep the existing scheduled row and its metadata. Virtual IDs cannot be persisted.
  const next=assignments.flatMap(a=>{
    if(!matchingIds.has(a.id))return [a];
    const virtual=isVirtual(a);
    if(virtual&&(persistedDates.has(a.date)||chosenVirtualDates.has(a.date)))return [];
    if(virtual)chosenVirtualDates.add(a.date);
    return [{...a,id:virtual?newId():a.id,generated:undefined,disabled:undefined,targetAmount:a.targetAmount??1,completed,completedAt:completed?(a.scheduledTime??time):undefined}];
  });
  if(completed&&!matching.length)next.push({id:newId(),goalId:goal.id,date:plannerDate,occurrenceDate:dates[0]===plannerDate?undefined:dates[0],periodKey:computePeriodKey(goal.cadence,new Date(dates[0]+"T00:00:00")),completed:true,completedAt:time,targetAmount:1});
  const cache=new Set(goal.completedDates??[]);
  for(const date of dates) {if(completed)cache.add(date);else cache.delete(date);}
  return {goal:{...goal,completedDates:[...cache].sort()},assignments:next};
}
