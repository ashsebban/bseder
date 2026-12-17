import test from "node:test";
import assert from "node:assert/strict";
import { setBinaryCompletion,isBinaryOccurrenceComplete } from "../src/features/goals/lib/goal-completion";
import type { Goal } from "../src/features/goals/types/goal";
import type { DayAssignment } from "../src/features/planner/lib/day-assignment-store";
const goal:Goal={id:"g",title:"Tefillin",cadence:"daily",type:"binary",status:"ongoing"};
const date="2026-12-13";
test("complete unscheduled goal and undo using the same durable assignment",()=>{
 const done=setBinaryCompletion(goal,[],[date],true,date,"09:00",()=>"new-id")!;
 assert.equal(done.assignments[0].id,"new-id");
 assert.equal(done.assignments[0].completed,true);
 assert.equal(isBinaryOccurrenceComplete(done.goal,done.assignments,date),true);
 const undone=setBinaryCompletion(done.goal,done.assignments,[date],false,date,"09:00",()=>"unused")!;
 assert.equal(undone.assignments[0].id,"new-id");assert.equal(undone.assignments[0].completed,false);
 assert.equal(isBinaryOccurrenceComplete(undone.goal,undone.assignments,date),false);
});
test("completing a scheduled item preserves its schedule and promotes a virtual ID",()=>{
 const a:DayAssignment={id:"generated:g:"+date,goalId:"g",date,generated:true,completed:false,scheduledTime:"08:30",durationMins:30};
 const r=setBinaryCompletion(goal,[a],[date],true,date,"09:00",()=>"durable")!;
 assert.equal(r.assignments.length,1);assert.equal(r.assignments[0].id,"durable");assert.equal(r.assignments[0].scheduledTime,"08:30");assert.equal(r.assignments[0].durationMins,30);
});
test("do not overwrite an existing different obligation on the same planner date",()=>{
 const a:DayAssignment={id:"x",goalId:"g",date,occurrenceDate:"2026-12-14",completed:true};
 assert.equal(setBinaryCompletion(goal,[a],[date],true,date,"09:00",()=>"new"),null);
});
test("undo a weekly period leaves unrelated dates intact",()=>{
 const weekly={...goal,cadence:"weekly" as const,completedDates:["2026-12-06",date]};
 const a:DayAssignment={id:"x",goalId:"g",date,completed:true};
 const r=setBinaryCompletion(weekly,[a],[date],false,date,"09:00",()=>"new")!;
 assert.deepEqual(r.goal.completedDates,["2026-12-06"]);assert.equal(r.assignments[0].completed,false);
});

test("a generated duplicate cannot overwrite or duplicate a persisted scheduled row",()=>{
 const real:DayAssignment={id:"real",goalId:"g",date,completed:false,scheduledTime:"08:30"};
 const virtual:DayAssignment={id:"generated:g:"+date,goalId:"g",date,completed:false,generated:true};
 const r=setBinaryCompletion(goal,[virtual,real],[date],true,date,"09:00",()=>"new")!;
 assert.equal(r.assignments.length,1);assert.equal(r.assignments[0].id,"real");assert.equal(r.assignments[0].scheduledTime,"08:30");
});
