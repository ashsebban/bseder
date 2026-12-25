import test from "node:test";
import assert from "node:assert/strict";
import { eventsOn, toEvent, type GoogleEvent } from "../src/features/google-calendar/lib/events";
import { dateIn, finishedPlan, isTimeZone, planChanges, toPlanEvent, type Plan } from "../src/features/google-calendar/lib/plans";
import { open, seal } from "../src/features/google-calendar/lib/token-box";

const at = (iso: string) => new Date(iso).toISOString(); // no zone: this machine's clock, like the app
const timed = (id: string, start: string, end: string): GoogleEvent => ({ id, title: id, allDay: false, start: at(start), end: at(end), color: null, url: null });

test("events land on the right day and minute", () => {
  const events = [
    timed("carpool", "2026-12-24T15:10:00", "2026-12-24T15:40:00"), timed("wedding", "2026-12-24T19:00:00", "2026-12-25T01:00:00"),
    timed("until midnight", "2026-12-23T22:00:00", "2026-12-24T00:00:00"), timed("flight", "2026-12-23T20:00:00", "2026-12-25T06:00:00"),
  ];
  const day = eventsOn(events, "2026-12-24");
  assert.deepEqual(day.timed.map(e => [e.id, e.startMins, e.endMins]), [["carpool", 910, 940], ["wedding", 1140, 1440]]);
  assert.deepEqual(day.allDay.map(e => e.id), ["flight"]);
  assert.deepEqual(eventsOn(events, "2026-12-25").timed.map(e => [e.id, e.startMins, e.endMins]), [["wedding", 0, 60], ["flight", 0, 360]]);
});
test("an all-day event stops before the end date Google gives", () => {
  const trip: GoogleEvent = { ...timed("trip", "2026-12-24T00:00:00", "2026-12-24T00:00:00"), allDay: true, start: "2026-12-24", end: "2026-12-26" };
  assert.deepEqual(["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"].map(d => eventsOn([trip], d).allDay.length), [0, 1, 1, 0]);
});
test("declined, cancelled and odd events are left out, and only Google links are kept", () => {
  const raw = { id: "1", summary: "Lunch", start: { dateTime: "2026-12-24T12:00:00Z" }, end: { dateTime: "2026-12-24T13:00:00Z" } };
  assert.equal(toEvent(raw, "c", null)?.title, "Lunch");
  assert.equal(toEvent({ ...raw, summary: undefined }, "c", null)?.title, "Busy");
  assert.equal(toEvent({ ...raw, status: "cancelled" }, "c", null), null);
  assert.equal(toEvent({ ...raw, attendees: [{ self: true, responseStatus: "declined" }] }, "c", null), null);
  assert.equal(toEvent({ ...raw, eventType: "workingLocation" }, "c", null), null);
  assert.equal(toEvent({ ...raw, htmlLink: "javascript:alert(1)" }, "c", null)?.url, null);
});
test("the saved key opens only for its own account and secret", () => {
  const sealed = seal("google-key", "user-1", "secret");
  assert.equal(sealed.includes("google-key"), false);
  assert.equal(open(sealed, "user-1", "secret"), "google-key");
  assert.equal(open(sealed, "user-2", "secret"), null);
  assert.equal(open(sealed, "user-1", "other"), null);
  assert.equal(open("junk", "user-1", "secret"), null);
});

const plan: Plan = { id: "0b0f7c1e-1111-4222-8333-944455556666", date: "2026-12-31", time: "23:30", minutes: 60, title: "Night seder", location: null, done: false };
test("a plan becomes a Google event on the same clock time, even past midnight", () => {
  const { id, body } = toPlanEvent(plan, "America/New_York");
  assert.match(id, /^[a-v0-9]{32}$/);
  assert.deepEqual([body.start, body.end], [{ dateTime: "2026-12-31T23:30:00", timeZone: "America/New_York" }, { dateTime: "2027-01-01T00:30:00", timeZone: "America/New_York" }]);
  assert.equal(toPlanEvent({ ...plan, done: true }, "America/New_York").body.summary, "✓ Night seder");
});
test("a goal finished at a time is sent where the timeline shows it, and still belongs to that day after midnight", () => {
  assert.deepEqual(finishedPlan(new Date("2026-12-25T08:05:00Z"), 15), { date: "2026-12-25", time: "07:50", day: "2026-12-25" });
  const late = toPlanEvent({ ...plan, ...finishedPlan(new Date("2026-12-26T00:10:00Z"), 30), minutes: 30, done: true }, "America/New_York").body;
  assert.deepEqual([late.start, late.end].map(x => (x as { dateTime: string }).dateTime), ["2026-12-25T23:40:00", "2026-12-26T00:10:00"]);
  assert.equal((late.extendedProperties as { private: { besederDate: string } }).private.besederDate, "2026-12-26");
});
test("only what changed is sent, and past days and other people's events are left alone", () => {
  const same = toPlanEvent(plan, "UTC"), moved = toPlanEvent({ ...plan, id: "b", time: "20:00" }, "UTC"), fresh = toPlanEvent({ ...plan, id: "c" }, "UTC");
  const mark = (same.body.extendedProperties as { private: { beseder: string } }).private.beseder;
  const changes = planChanges([same, moved, fresh], [
    { id: same.id, mark, date: "2026-12-31" }, { id: "b", mark: "old", date: "2026-12-31" },
    { id: "gone", mark: "x", date: "2026-12-30" }, { id: "past", mark: "x", date: "2026-12-29" }, { id: "theirs" },
  ], "2026-12-30");
  assert.deepEqual([changes.add.map(e => e.id), changes.change.map(e => e.id), changes.remove], [["c"], ["b"], ["gone"]]);
});
test("today is worked out in the person's own time zone", () => {
  assert.equal(dateIn("America/New_York", new Date("2026-12-25T03:00:00Z")), "2026-12-24");
  assert.deepEqual(["Asia/Jerusalem", "Mars/Base", "", null].map(isTimeZone), [true, false, false, false]);
});
