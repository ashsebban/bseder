import { test } from "node:test";
import { strict as assert } from "node:assert";
import { trackerStreaks } from "../src/features/goals/lib/tracker-streaks";
import { asDay, records } from "../src/features/goals/lib/history-edits";

test("Havdalah uses the checklist Saturday and skips an exempt week", () => {
  const dates = records(
    {
      id: "h",
      title: "Havdalah",
      cadence: "weekly",
      type: "binary",
      status: "ongoing",
      completedDates: ["2026-11-28"],
    },
    [
      {
        id: "a",
        goalId: "h",
        date: "2026-12-12",
        loggedDate: "2026-12-13",
        completed: true,
      },
    ],
  );
  const eligible = (d: string) => asDay(d).getDay() === 6 && d !== "2026-12-05";
  const run = (today: string) =>
    trackerStreaks(
      "2026-11-28",
      today,
      true,
      eligible,
      new Set(dates),
      new Set(),
    );
  assert.deepEqual(run("2026-12-19"), { current: 2, best: 2 });
  assert.deepEqual(run("2026-12-21"), { current: 0, best: 2 });
});

test("daily best survives a gap and today's open date only breaks on an explicit miss", () => {
  const done = new Set(["2026-12-01", "2026-12-02", "2026-12-04"]);
  const run = () =>
    trackerStreaks(
      "2026-12-01",
      "2026-12-05",
      false,
      () => true,
      done,
      new Set(),
    );
  assert.deepEqual(run(), { current: 1, best: 2 });
  assert.deepEqual(
    trackerStreaks(
      "2026-12-01",
      "2026-12-05",
      false,
      () => true,
      done,
      new Set(["2026-12-05"]),
    ),
    { current: 0, best: 2 },
  );
  done.add("2026-12-05");
  assert.deepEqual(run(), { current: 2, best: 2 });
});

test("flexible weeks count once and future records do not extend a streak", () => {
  assert.deepEqual(
    trackerStreaks(
      "2026-12-13",
      "2026-12-21",
      true,
      () => true,
      new Set(["2026-12-13", "2026-12-17", "2026-12-22"]),
      new Set(),
    ),
    { current: 1, best: 1 },
  );
});
