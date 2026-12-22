import test from "node:test";
import assert from "node:assert/strict";
import { calendarPreferencesFromUserPreferences, normalizeCalendarPreferences, toPersistedCalendarPreferences, mergeCalendarPreferences } from "../src/features/settings/lib/calendar-preference-utils";
import { customLocationSchema, calendarPreferencePatchSchema } from "../src/features/settings/lib/custom-location";

const customLocation = { lat: 31.778, lng: 35.235, tzid: "Asia/Jerusalem", label: "Jerusalem" };

test("custom location survives settings write and database read mappings", () => {
  const prefs = normalizeCalendarPreferences({ locationKey: "zip", customLocation });
  const stored = toPersistedCalendarPreferences(prefs);
  assert.deepEqual(stored.customLocation, customLocation);
  assert.deepEqual(calendarPreferencesFromUserPreferences(stored as any).customLocation, customLocation);
});
test("a preset location can clear custom coordinates", () => {
  const stored = toPersistedCalendarPreferences(normalizeCalendarPreferences({ locationKey: "new-york" }));
  assert.equal(stored.customLocation, null);
  assert.equal(calendarPreferencesFromUserPreferences(stored as any).customLocation, undefined);
});
test("server preferences win over stale browser values", () => {
  assert.equal(mergeCalendarPreferences({ timeFormat: "24h" }, { timeFormat: "12h" }).timeFormat, "24h");
});
test("no server preferences retains local-only values", () => {
  assert.equal(mergeCalendarPreferences({}, { timeFormat: "24h" }).timeFormat, "24h");
});
test("invalid coordinates and timezone are rejected", () => {
  assert.equal(customLocationSchema.safeParse({ ...customLocation, lat: 100 }).success, false);
  assert.equal(customLocationSchema.safeParse({ ...customLocation, tzid: "not/a/zone" }).success, false);
  assert.equal(normalizeCalendarPreferences({ customLocation: { ...customLocation, lat: Infinity } }).customLocation, undefined);
});
test("settings validation strips ownership and validates enum values", () => {
  assert.deepEqual(calendarPreferencePatchSchema.parse({ userId: "foreign", timeFormat: "24h" }), { timeFormat: "24h" });
  assert.equal(calendarPreferencePatchSchema.safeParse({ timeFormat: "25h" }).success, false);
});
test("missed task behavior survives its database round trip", () => {
  const stored = toPersistedCalendarPreferences(normalizeCalendarPreferences({ missedBehavior: "forgive" }));
  assert.equal(calendarPreferencesFromUserPreferences(stored as any).missedBehavior, "forgive");
});
