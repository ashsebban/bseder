import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
  asDay,
  backup,
  clean,
  editDay,
  restore,
  weeklyDates,
  type HistoryState,
} from "../src/features/goals/lib/history-edits";
import { isGoalApplicableOnDate } from "../src/features/goals/lib/goal-applicability";
import type { Goal } from "../src/features/goals/types/goal";

const day = "2026-12-05";
const goal: Goal = {
  id: "h",
  title: "Havdalah",
  type: "binary",
  cadence: "weekly",
  activeDays: ["Sat"],
  status: "ongoing",
};
const state: HistoryState = {
  goals: [goal],
  rows: [
    {
      id: "a",
      goalId: "h",
      date: day,
      completed: true,
      scheduledTime: "18:00",
      durationMins: 5,
    },
  ],
};

test("weekly tracking follows Saturdays and separates actual completion from obligation", () => {
  assert.deepEqual(weeklyDates(goal, asDay("2026-12-21"), 0), [
    "2026-11-28",
    day,
    "2026-12-12",
    "2026-12-19",
  ]);
  const result = editDay(
    { goals: [goal], rows: [{ ...state.rows[0], scheduledTime: undefined }] },
    goal,
    day,
    "done",
    "2026-12-06",
    "09:00",
    5,
  );
  assert.equal(result.rows[0].loggedDate, "2026-12-06");
  assert.deepEqual(result.goals[0].completedDates, [day]);
  const exc = editDay(result, result.goals[0], day, "exempt", day);
  assert.equal(isGoalApplicableOnDate(exc.goals[0], day), false);
  assert.equal(isGoalApplicableOnDate(exc.goals[0], "2026-12-12"), true);
});

test("cleaning preserves plans and recovery refuses expired or conflicting edits", () => {
  const next = clean(state, ["h"], day, day, "completions");
  assert.equal(next.rows[0].scheduledTime, "18:00");
  assert.equal(next.rows[0].completed, false);
  const undo = backup(state, next, ["h"], day, day, "test");
  assert.equal(restore(next, undo).rows[0].completed, true);
  assert.throws(() => restore(state, undo));
  assert.throws(() =>
    restore(next, { ...undo, time: Date.now() - 31 * 86400000 }),
  );
});
