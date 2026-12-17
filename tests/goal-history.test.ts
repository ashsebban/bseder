import test from "node:test";
import assert from "node:assert/strict";
import { buildGoalHistory } from "../src/features/goals/lib/goal-history";
import type { Goal } from "../src/features/goals/types/goal";
const goal: Goal={id:"g",title:"Learning",cadence:"daily",type:"binary",status:"ongoing",completedDates:["2026-12-12","2026-12-16","2026-12-12"]};
test("history deduplicates recorded days and excludes future completions",()=>{
 const h=buildGoalHistory(goal,[],new Date(2026,11,13));
 assert.equal(h.days.length,28);assert.equal(h.completedDays,1);assert.deepEqual(h.futureDates,["2026-12-16"]);
});
test("absent completion records are not inferred as missed",()=>{
 const h=buildGoalHistory({...goal,completedDates:[]},[],new Date(2026,11,13));
 assert.equal(h.completedDays,0);assert.equal(h.days.some(d=>d.completed),false);
});
