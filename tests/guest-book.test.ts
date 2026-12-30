import test from "node:test";
import assert from "node:assert/strict";
import { guestProfile } from "../src/features/shabbos/lib/guest";
import { mealsFor, planSchema } from "../src/features/shabbos/lib/plan";
import { COURSES } from "../src/features/cookbook/lib/recipe";

test("private guest details cannot enter a shared plan", () => {
  const guest = guestProfile.parse({
    id: "guest1", name: "Rivky", phone: "555", notes: "Private", allergies: "Peanuts",
    visited: "2026-12-05", status: "Married", relationships: "Cousin", photo: "",
  });
  const plan = planSchema.parse({ meals: [{ id: "night-0", guests: [guest], dishes: [] }], shopping: [] });
  assert.deepEqual(plan.meals[0]?.guests, [{ id: guest.id, name: guest.name }]);
  assert.equal(guestProfile.safeParse({ ...guest, visited: "2026-02-31" }).success, false);
  assert.equal(guestProfile.safeParse({ ...guest, photo: "https://example.com/tracker" }).success, false);
});

test("all Shabbos and fast-day menu courses are cookbook categories", () => {
  const day = new Date(2026, 11, 5);
  for (const fast of [true, false]) for (const meal of mealsFor(day, day, fast)) {
    for (const course of meal.courses) assert.ok(COURSES.some(c => c === course), course);
  }
});
