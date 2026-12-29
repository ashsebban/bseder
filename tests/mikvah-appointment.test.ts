import test from "node:test";
import assert from "node:assert/strict";
import { addAppointment, directionsUrl, leaveAt, stepDrive } from "../src/features/mikvahs/lib/appointment";

const base = { name: "Test Mikvah", address: "1 Main Street", date: "2026-12-30", time: "18:30", minutes: 60 };
const ids = () => { let n = 0; return () => `id${++n}`; };

test("a private appointment never says mikvah, the name or the address", () => {
  const next = addAppointment([], [], { ...base, isPrivate: true, driveMinutes: 14, distance: "0.9 mi" }, ids());
  assert.deepEqual(next.goals.map(g => g.title), ["Drive · 0.9 mi", "Appointment"]);
  assert.doesNotMatch(JSON.stringify(next), /mikvah|main street/i);
});
test("a full one shows where it is", () => {
  const next = addAppointment([], [], { ...base, isPrivate: false }, ids());
  assert.equal(next.goals.length, 1);
  assert.equal(next.goals[0]!.title, "Mikvah · Test Mikvah");
  assert.equal(next.assignments[0]!.location, "Test Mikvah · 1 Main Street");
});
test("the drive ends when the appointment starts, and what was there stays", () => {
  const first = addAppointment([], [], { ...base, isPrivate: true }, ids());
  const next = addAppointment(first.goals, first.assignments, { ...base, isPrivate: true, driveMinutes: 14 });
  assert.equal(next.assignments.length, 3);
  assert.equal(next.assignments[1]!.scheduledTime, "18:16");
  assert.equal(next.assignments[1]!.durationMins, 14);
  assert.equal(next.assignments[2]!.id, next.id);
});
test("a drive that would start the day before is left out", () => {
  assert.equal(leaveAt("00:10", 20), undefined);
  assert.equal(addAppointment([], [], { ...base, time: "00:10", isPrivate: true, driveMinutes: 20 }).goals.length, 1);
});
test("the drive moves in fives and stays sensible", () => {
  assert.deepEqual([stepDrive(6, true), stepDrive(10, true), stepDrive(6, false), stepDrive(12, false), stepDrive(5, false), stepDrive(240, true)], [10, 15, 5, 10, 5, 240]);
});
test("Google Maps opens with the trip, and only asks for her place when we don't have one to give", () => {
  const url = new URL(directionsUrl("1 Main Street, Teaneck, NJ", { lat: 40.79, lng: -73.97 }));
  assert.deepEqual(Object.fromEntries(url.searchParams), { api: "1", destination: "1 Main Street, Teaneck, NJ", travelmode: "driving", origin: "40.79,-73.97" });
  assert.equal(new URL(directionsUrl("1 Main Street")).searchParams.has("origin"), false);
});
