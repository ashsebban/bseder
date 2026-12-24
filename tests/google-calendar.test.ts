import test from "node:test";
import assert from "node:assert/strict";
import { eventsOn, toEvent, type GoogleEvent } from "../src/features/google-calendar/lib/events";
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
