import test from "node:test";
import assert from "node:assert/strict";
import { MIKVAHS, mikvahsFor, type Mikvah } from "../src/features/mikvahs/content/mikvahs";

test("unchecked listings are for admins only", () => {
  const unchecked = MIKVAHS.map(m => ({ ...m, checkedOn: undefined }));
  for (const gender of ["female", "male", "unspecified"] as const) assert.deepEqual(mikvahsFor(gender, false, unchecked), []);
  assert.equal(mikvahsFor("male", true, unchecked).length, MIKVAHS.length);
});
test("women see women's, men see men's, everyone sees keilim", () => {
  const checked: Mikvah[] = MIKVAHS.map(m => ({ ...m, checkedOn: "2026-12-24" }));
  const kinds = (g: "female" | "male" | "unspecified") => [...new Set(mikvahsFor(g, false, checked).map(m => m.for))].sort();
  assert.deepEqual(kinds("female"), ["keilim", "women"]);
  assert.deepEqual(kinds("male"), ["keilim", "men"]);
  assert.deepEqual(kinds("unspecified"), ["keilim"]);
});
test("every listing can be reached and found, and gives no door code", () => {
  assert.equal(new Set(MIKVAHS.map(m => m.id)).size, MIKVAHS.length);
  for (const m of MIKVAHS) {
    assert.ok(m.phone ? /^\d{3}-\d{3}-\d{4}$/.test(m.phone) : m.email, m.id);
    assert.ok(m.checkedOn ? !m.missing : m.missing, `${m.id}: checked, or says why not`);
    assert.match(m.address, /, NY \d{5}$/, m.id);
    assert.ok(m.lat > 40.7 && m.lat < 40.9 && m.lng > -74.03 && m.lng < -73.9, m.id);
    assert.doesNotMatch(`${m.finding ?? ""} ${m.booking} ${m.hours}`, /\bcode\b/i, m.id);
  }
});
