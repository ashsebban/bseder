import test from "node:test";
import assert from "node:assert/strict";
import { snapTimelineStart, timelineDropStart } from "../src/features/calendar/lib/timeline-drag";

test("snaps to closest increment and keeps the event within its day", () => {
  assert.equal(snapTimelineStart(628, 15, 30), 630);
  assert.equal(snapTimelineStart(-30, 15, 60), 0);
  assert.equal(snapTimelineStart(1430, 15, 60), 1380);
  assert.equal(snapTimelineStart(1430, 15, 17), 1410);
  assert.equal(snapTimelineStart(100, 15, 1440), 0);
});
test("new items snap to the indicated slot; existing events keep their grab offset", () => {
  assert.equal(timelineDropStart(720, 15, 30), 720);
  assert.equal(timelineDropStart(720, 15, 30, 665, 695), 690);
  assert.equal(timelineDropStart(720, 15, 30, 665, 695), timelineDropStart(735, 15, 30, 665, 710));
});
test("invalid duration and snap values cannot create a placement", () => {
  assert.equal(snapTimelineStart(100, 0, 30), null);
  assert.equal(snapTimelineStart(100, 15, 1441), null);
  assert.equal(snapTimelineStart(NaN, 15, 30), null);
});
