import test from "node:test";
import assert from "node:assert/strict";
import { planMinyanToCalendar, persistMinyanToCalendar } from "../src/features/shuls/lib/add-minyan-to-calendar";
import { parseGoDavenV2Response } from "../src/features/shuls/lib/godaven-v2-parser";
import { sectionize } from "../src/features/shuls/lib/sectionize";
import { addFavorite, getFavoriteIds } from "../src/features/shuls/lib/favorites";
import type { Goal } from "../src/features/goals/types/goal";
import type { DayAssignment } from "../src/features/planner/lib/day-assignment-store";

const prayerGoal: Goal = { id: "__pack_maariv__", title: "Daven Maariv", cadence: "daily", type: "binary", status: "ongoing" };
const params = { storageScope: "user-a", prayer: "maariv" as const, shulName: "Test Shul", address: "123 Test Road", time: "23:30", date: "2026-11-08" };
const upstream = { total: 1, num_of_pages: 1, shuls: [{ id: 7, name: "TEST SHUL", formatted_address: "123 Test Road", phone: "2125551234", nusach: "sefard", distance: 0.5, location_point: { type: "Point", coordinates: [-73.9, 40.7] as [number, number] }, todays_time: "00:30:00", type: "mariv" }] };

function browserStorage(t: any) {
  const old = { window: (globalThis as any).window, localStorage: (globalThis as any).localStorage, CustomEvent: (globalThis as any).CustomEvent };
  const values = new Map<string, string>();
  const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v), removeItem: (k: string) => values.delete(k) };
  (globalThis as any).localStorage = storage;
  (globalThis as any).CustomEvent = class { constructor(public type: string, public detail: unknown) {} };
  (globalThis as any).window = { localStorage: storage, setTimeout: (fn: () => void) => { fn(); return 0; }, dispatchEvent: () => true };
  t.after(() => Object.assign(globalThis, old));
  return values;
}

test("GoDaven parsing preserves coordinates, prayer, phone and midnight Maariv", () => {
  const [occurrence] = parseGoDavenV2Response(upstream, 21 * 60);
  assert.equal(occurrence.minutesUntil, 210);
  assert.equal(occurrence.prayer, "maariv");
  assert.equal(occurrence.nusach, "sfard");
  assert.equal(occurrence.lat, 40.7);
  assert.equal(occurrence.lng, -73.9);
  assert.equal(occurrence.phone, "(212) 555-1234");
});
test("tomorrow offsets remain relative to the searched day", () => {
  const [occurrence] = parseGoDavenV2Response(upstream, -60);
  assert.equal(occurrence.minutesUntil, 90);
});
test("sections distinguish favorites, upcoming, expired and no-time groups", () => {
  const occurrence = parseGoDavenV2Response(upstream, 0)[0];
  const groups = ["fav", "near", "past", "none"].map((id, i) => ({ shulId: id, shulName: id, address: "", lat: 0, lng: 0, nusach: "ashkenaz" as const, distanceMiles: i, occurrences: i === 3 ? [] : [{ ...occurrence, minutesUntil: i === 2 ? -20 : 30 }] }));
  const sections = sectionize(groups, new Set(["fav"]), g => g.occurrences.some(o => o.minutesUntil >= 0));
  assert.equal(sections.favorites[0].shulId, "fav"); assert.equal(sections.closest[0].shulId, "near"); assert.equal(sections.expired[0].shulId, "past"); assert.equal(sections.noTimes[0].shulId, "none");
});
test("planning preserves date and location while replacing an unfinished session", () => {
  const old: DayAssignment = { id: "a", goalId: prayerGoal.id, date: params.date, completed: false, scheduledTime: "19:00" };
  const update = planMinyanToCalendar(params, [prayerGoal], [old]);
  assert.equal(update.result.kind, "replaced"); assert.equal(update.assignments[0].date, params.date); assert.equal(update.assignments[0].location, "Test Shul · 123 Test Road"); assert.equal(old.scheduledTime, "19:00");
});
test("completed history remains while fallback goals retain the selected date", () => {
  const old = { id: "done", goalId: prayerGoal.id, date: params.date, completed: true };
  assert.equal(planMinyanToCalendar(params, [prayerGoal], [old]).assignments.length, 2);
  const update = planMinyanToCalendar(params, [], []);
  assert.equal(update.goals[0].dueDate, params.date); assert.equal(update.result.kind, "adhoc");
});
test("durable save loads server prayer goals and commits once before success", async t => {
  const storage = browserStorage(t);
  const calls: Array<{ url: string; options?: RequestInit }> = [];
  t.mock.method(globalThis, "fetch", async (url: string, options?: RequestInit) => {
    calls.push({ url, options });
    if (url === "/api/goals") return Response.json({ goals: [prayerGoal] });
    if (url === "/api/assignments") return Response.json({ assignments: [] });
    assert.equal(storage.size, 0, "local success waits for API acknowledgement");
    return Response.json({ ok: true });
  });
  await persistMinyanToCalendar(params);
  assert.equal(calls.length, 3);
  assert.equal(calls[2].url, "/api/planner-sync");
  const snapshot = JSON.parse(calls[2].options!.body as string);
  assert.equal(snapshot.expectedUserId, params.storageScope); assert.deepEqual(snapshot.goals, [prayerGoal]);
  assert.equal(snapshot.assignments[0].goalId, prayerGoal.id);
  assert.ok(storage.has("steinberg_day_assignments.v1::user-a"));
});
test("failed atomic save never publishes local-only success", async t => {
  const storage = browserStorage(t);
  t.mock.method(globalThis, "fetch", async (url: string) => url === "/api/goals" ? Response.json({ goals: [] }) : url === "/api/assignments" ? Response.json({ assignments: [] }) : Response.json({ error: "Unavailable" }, { status: 503 }));
  await assert.rejects(persistMinyanToCalendar(params), /Unavailable/); assert.equal(storage.size, 0);
});
test("favorites remain isolated between accounts", t => {
  browserStorage(t);
  const occurrence = parseGoDavenV2Response(upstream, 0)[0];
  addFavorite("user-a", occurrence);
  assert.equal(getFavoriteIds("user-a").has(occurrence.shulId), true);
  assert.equal(getFavoriteIds("user-b").size, 0);
});
