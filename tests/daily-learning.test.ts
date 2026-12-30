import test from "node:test";
import assert from "node:assert/strict";
import { learningReading } from "../src/features/goals/lib/goal-programs";
import { PROGRAMS, learningId } from "../src/features/goals/lib/learning-programs";
import { getDailyBacklogEntries } from "../src/features/goals/lib/daily-backlog";
import { isGoalApplicableOnDate } from "../src/features/goals/lib/goal-applicability";

test("Hebcal readings use the selected local date and distinct program ids", () => {
  const date = new Date(2026, 11, 29, 23, 59);
  assert.equal(new Set(PROGRAMS.map(([k]) => learningId(k))).size, 20);
  for (const [key] of PROGRAMS) assert.ok(learningReading(key, date)?.label, key);
  assert.equal(learningReading("daf-yomi", date)?.label, "Temurah 9");
  assert.match(learningReading("dirshuAmudYomi", date)!.url!, /Sukkah\.37b/);
  assert.equal(learningReading("psalms", date)?.label, "Psalms 90-96");
  assert.match(learningReading("seferHaMitzvot", date)!.url!, /chabad.org.*12\/29\/2026/);
  assert.equal(learningReading("rambam3", new Date(2026, 11, 8))?.parts?.length, 2);
  assert.equal(learningReading("yerushalmi-schottenstein", date)?.url, undefined);
});

test("catch-up uses the original passage and skips days with no reading", () => {
  const goal = { id: "study", title: "929", programKey: "929", type: "binary", cadence: "daily", status: "ongoing", ifUnfinished: "backlog", startDate: "2026-12-31" } as const;
  assert.equal(isGoalApplicableOnDate(goal, "2027-01-01"), false);
  const backlog = getDailyBacklogEntries(goal, new Date(2027, 0, 3));
  assert.deepEqual(backlog.map(e => e.date), ["2026-12-31"]);
  assert.match(backlog[0]!.parts![0]!.url!, /Isaiah\.16/);
});
