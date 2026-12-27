import test from "node:test";
import assert from "node:assert/strict";
import { dial, readDetails, readSearch, roughly } from "../src/features/mikvahs/lib/directory";
import { readFileSync, readdirSync } from "node:fs";
import { kindsFor, MIKVAHS, mikvahsFor, type Mikvah } from "../src/features/mikvahs/content/mikvahs";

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

const row = { id: "12", name: "Test &amp; Mikvah ", shul: "", type: null, address: "1 Main St ", city: "Teaneck ", state: "NJ", country: "United States", latitude: "40.9", longitude: "-74.0" };
test("reads a directory answer, and skips a row it can't place", () => {
  const found = readSearch({ success: true, result: [row, { ...row, id: "../x" }, { ...row, id: "13", latitude: "" }, null] })!;
  assert.deepEqual(found, [{ id: "12", name: "Test & Mikvah", shul: undefined, address: "1 Main St", place: "Teaneck, NJ", country: "United States", lat: 40.9, lng: -74 }]);
});
test("an answer it doesn't understand is a failure, not an empty list", () => {
  for (const answer of [null, "<html>", {}, { success: false, result: [] }, { success: true, result: [{ title: "?" }] }]) assert.equal(readSearch(answer), null);
  assert.deepEqual(readSearch({ success: true, result: [] }), []);
  assert.equal(readDetails({ success: true }), null);
});
test("details drop door codes, unsafe links and markup", () => {
  const d = readDetails({ success: true, id: "12", phone1: "212-555-0100", phone2: "212-555-0100", website: "javascript:alert(1)", url: "https://evil.example/mikvah.org", email: "a@b.com?bcc=c@d.com",
    schedule: "<b>Sun-Thu</b> 7-9 PM<br>Door code 1234", notes: null, type: "Unknown - location of rainwater pool not known", isHandicap: null })!;
  assert.deepEqual(d.phones, ["212-555-0100"]);
  assert.equal(d.schedule, "Sun-Thu 7-9 PM");
  for (const gone of [d.website, d.page, d.email, d.notes, d.built, d.access]) assert.equal(gone, undefined);
});
test("phone links dial, at home and abroad", () => {
  assert.equal(dial("905-731-4068", "Canada"), "tel:+19057314068");
  assert.equal(dial("718-555-0100 ext 5", "United States"), "tel:+17185550100");
  assert.equal(dial("+972 2 555 0100", "Israel"), "tel:+97225550100");
  assert.equal(dial("02-555-0100", "Israel"), "tel:025550100");
});
test("only the area is sent on", () => assert.equal(roughly(40.788123), 40.79));
test("mikvah.org's private addresses are not in this public repo", () => {
  const files = ["src", "app", "docs", "tests", "e2e", "scripts"].flatMap(dir => (readdirSync(dir, { recursive: true }) as string[]).filter(f => /\.(tsx?|mjs|md|py)$/.test(f)).map(f => `${dir}/${f}`));
  const address = new RegExp("mikvah\\.org/" + "api", "i");
  assert.deepEqual(files.filter(f => address.test(readFileSync(f, "utf8"))), []);
});
test("each person's own mikvahs come first, for admins too", () => {
  assert.deepEqual(kindsFor("male", mikvahsFor("male", true)), ["men", "keilim", "women"]);
  assert.deepEqual(kindsFor("female", mikvahsFor("female", false)), ["women", "keilim"]);
  assert.deepEqual(kindsFor("unspecified", mikvahsFor("unspecified", false)), ["keilim"]);
});
