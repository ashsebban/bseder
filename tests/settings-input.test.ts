import test from "node:test";
import assert from "node:assert/strict";
import { calendarPreferencesInput, onboardingInput, profileNameInput } from "../src/features/settings/lib/settings-input";
import { defaultCalendarPreferences } from "../src/features/settings/lib/calendar-preferences";
import { toPersistedCalendarPreferences } from "../src/features/settings/lib/calendar-preference-utils";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("what the settings page sends is accepted", () => {
  assert.equal(calendarPreferencesInput.safeParse(toPersistedCalendarPreferences(defaultCalendarPreferences)).success, true);
  assert.equal(calendarPreferencesInput.safeParse({ timeFormat: "24h" }).success, true);
  assert.equal(calendarPreferencesInput.safeParse({ timelineDefaultDurationMins: 90 }).success, true);
});
test("every real location and the two custom ones are accepted", () => {
  // The location list imports a library the test runner can't load, so read its source instead
  // and turn each city name into a key the same way locations.ts does.
  const source = readFileSync(join(__dirname, "../../src/features/calendar/lib/locations.ts"), "utf8");
  const presets = [...source.matchAll(/preset\("[^"]*", "([^"]+)"[^)]*\)/g)];
  assert.ok(presets.length > 20);
  // preset(group, label, lat, lng, tzid, key?): the 6th string argument, when present, is the key.
  const keys = presets.map(([call, label]) => [...call.matchAll(/"([^"]*)"/g)][3]?.[1] ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""))
    .concat("my-location", "zip");
  for (const locationKey of keys) assert.equal(calendarPreferencesInput.safeParse({ locationKey }).success, true, locationKey);
});
test("nested writes, unknown fields and made-up values are refused", () => {
  for (const bad of [
    { user: { update: { isAdmin: true } } },
    { userId: undefined, user: { create: { email: "x@example.test", isAdmin: true } } },
    { userId: "someone-else" },
    { timeFormat: { set: "24h" } },
    { timeFormat: "25h" },
    { weekStartsOn: 3 },
    { timelineSnapMins: 7 },
    { locationKey: "x".repeat(65) },
    { locationKey: "New York; DROP" },
  ]) assert.equal(calendarPreferencesInput.safeParse(bad).success, false, JSON.stringify(bad));
});
test("onboarding accepts the wizard's answers and refuses anything else", () => {
  const ok = { displayName: " Sam ", locationKey: "new-york", weekStartsOn: 0, timeFormat: "12h", havdalahOpinion: "42", referralSource: "Reddit" };
  const parsed = onboardingInput.safeParse(ok);
  assert.equal(parsed.success, true);
  assert.equal(parsed.success && parsed.data.displayName, "Sam");
  assert.equal(onboardingInput.safeParse({ ...ok, referralSource: undefined }).success, true);
  assert.equal(onboardingInput.safeParse({ ...ok, displayName: "   " }).success, false);
  assert.equal(onboardingInput.safeParse({ ...ok, displayName: "x".repeat(101) }).success, false);
  assert.equal(onboardingInput.safeParse({ ...ok, referralSource: "x".repeat(101) }).success, false);
  assert.equal(onboardingInput.safeParse({ ...ok, isAdmin: true }).success, false);
});
test("man or woman is saved, made-up values are refused, and an unset browser sends nothing", () => {
  const sent = (gender: "male" | "female" | "unspecified") => toPersistedCalendarPreferences({ ...defaultCalendarPreferences, gender });
  assert.equal(calendarPreferencesInput.safeParse(sent("female")).success, true);
  assert.equal(calendarPreferencesInput.safeParse({ gender: "other" }).success, false);
  assert.equal("gender" in sent("unspecified"), false, "so it can't erase the account's choice");
});
test("profile names are trimmed and limited to 100 characters", () => {
  assert.equal(profileNameInput.parse("  Sam  "), "Sam");
  assert.equal(profileNameInput.safeParse("").success, false);
  assert.equal(profileNameInput.safeParse("x".repeat(101)).success, false);
  assert.equal(profileNameInput.safeParse({ toString: () => "Sam" }).success, false);
});
