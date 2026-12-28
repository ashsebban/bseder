import test from "node:test";
import assert from "node:assert/strict";
import { milesText } from "../src/lib/distance";
import { dayLabel, driveText, durationText, leaveText, nusachLabel, untilText } from "../src/features/shuls/lib/format";

test("how long, how far and which nusach read the same everywhere", () => {
  assert.deepEqual([5, 60, 250].map(durationText), ["5 min", "1h", "4h 10m"]);
  assert.deepEqual([0.04, 0.3, 12.4].map(milesText), ["< 0.1 mi", "0.3 mi", "12 mi"]);
  assert.deepEqual(["sfard", "custom", "new one"].map(nusachLabel), ["Sfard", "", "new one"]);
  assert.equal(driveText({ durationMinutes: 0, provider: "estimate" }), "1 min drive est.");
});
test("a minyan is there to catch until five minutes in, and only today counts down", () => {
  assert.deepEqual([-6, -5, 0, 20].map(minutesUntil => untilText({ minutesUntil }, 0)), ["passed", "now", "now", "in 20 min"]);
  assert.equal(untilText({ minutesUntil: 20 }, 1), "");
});
test("when to leave counts the drive and the extra time asked for", () => {
  assert.equal(leaveText(30, 10, 5), "leave in 15 min");
  assert.equal(leaveText(12, 10, 5), "leave now");
  assert.equal(leaveText(5, 10), "too tight");
});
test("other days say which day", () => assert.deepEqual([-1, 0, 1, 2].map(n => dayLabel(n, new Date(2026, 11, 30))), ["Yesterday", "Today", "Tomorrow", "Fri, Jan 1"]));
