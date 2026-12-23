import test from "node:test";
import assert from "node:assert/strict";
import { MIKVAHS, mikvahsFor, type Mikvah } from "../src/features/mikvahs/content/mikvahs";

test("unconfirmed listings are for admins only", () => {
  const unconfirmed = MIKVAHS.map(m => ({ ...m, confirmedOn: undefined }));
  for (const gender of ["female", "male", "unspecified"] as const) assert.deepEqual(mikvahsFor(gender, false, unconfirmed), []);
  assert.equal(mikvahsFor("male", true, unconfirmed).length, MIKVAHS.length);
});
test("women see women's, men see men's, everyone sees keilim", () => {
  const confirmed: Mikvah[] = MIKVAHS.map(m => ({ ...m, confirmedOn: "2026-12-24" }));
  const kinds = (g: "female" | "male" | "unspecified") => [...new Set(mikvahsFor(g, false, confirmed).map(m => m.for))].sort();
  assert.deepEqual(kinds("female"), ["keilim", "women"]);
  assert.deepEqual(kinds("male"), ["keilim", "men"]);
  assert.deepEqual(kinds("unspecified"), ["keilim"]);
});
test("every listing can be called and found, and gives no door code", () => {
  assert.equal(new Set(MIKVAHS.map(m => m.id)).size, MIKVAHS.length);
  for (const m of MIKVAHS) {
    assert.match(m.phone, /^\d{3}-\d{3}-\d{4}$/, m.id);
    assert.match(m.address, /, NY \d{5}$/, m.id);
    assert.ok(m.lat > 40.7 && m.lat < 40.9 && m.lng > -74.03 && m.lng < -73.9, m.id);
    assert.doesNotMatch(`${m.finding ?? ""} ${m.booking} ${m.hours}`, /\bcode\b/i, m.id);
  }
});
