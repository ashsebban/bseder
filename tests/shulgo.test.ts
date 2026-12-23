import test from "node:test";
import assert from "node:assert/strict";
import { buildShulGoGroups, mapShulGoNusach, searchShulGo } from "../src/features/shuls/lib/shulgo";
import { isSavedShul, linkFavorites } from "../src/features/shuls/lib/consolidate-shuls";

const shul = { id: 7, name: "Example Shul", address: { street: "12 Main Street", city: "Lakewood", state: "NJ", zip: "08701" },
  location: { lat: 40.09, lng: -74.21 }, nusach: { code: "A", label: "Ashkenaz" }, url: "https://shulgo.com/shuls/example" };
const minyan = { tefillah: "maariv", starts_at: "2026-12-22T21:00:00-05:00", shul: { id: 7 } };
const q = { lat: 40.09, lng: -74.21, distance: 5, nusach: "", prayer: "maariv" as const, date: "2026-12-22", overnight: false, now: new Date("2026-12-23T01:30:00Z") };

test("a minyan is joined to its shul with local time, countdown and link", () => {
  const [g] = buildShulGoGroups([shul], [minyan], q)!;
  assert.equal(g?.shulId, "sg-7");
  assert.equal(g?.address, "12 Main Street, Lakewood, NJ 08701");
  assert.equal(g?.sourceUrl, "https://shulgo.com/shuls/example");
  assert.deepEqual(g?.occurrences.map(o => [o.time, o.minutesUntil]), [["21:00", 30]]);
});
test("an unfamiliar minyan format is refused, but no minyanim is a valid answer", () => {
  assert.equal(buildShulGoGroups([shul], [{ when: "9 PM" }], q), null);
  assert.equal(buildShulGoGroups([shul], [], q)?.length, 1);
});
test("other days, other tefillos, overnight Maariv and far shuls are left out", () => {
  const rows = [{ ...minyan, starts_at: "2026-12-23T21:00:00-05:00" }, { ...minyan, tefillah: "mincha" }, { ...minyan, starts_at: "2026-12-22T00:30:00-05:00" }];
  assert.equal(buildShulGoGroups([shul], rows, q)?.[0]?.occurrences.length, 0);
  assert.equal(buildShulGoGroups([shul], rows, { ...q, overnight: true })?.[0]?.occurrences[0]?.time, "00:30");
  assert.equal(buildShulGoGroups([{ ...shul, location: { lat: 41, lng: -74.21 } }], [], q)?.length, 0);
});
test("before 6 AM, today shows the rest of last night's Maariv and tonight's", () => {
  const rows = [{ ...minyan, starts_at: "2026-12-22T03:15:00-05:00" }, minyan];
  const [g] = buildShulGoGroups([shul], rows, { ...q, overnight: true, now: new Date("2026-12-22T07:53:00Z") })!;
  assert.deepEqual(g?.occurrences.map(o => [o.time, o.minutesUntil]), [["03:15", 22], ["21:00", 1087]]);
});
test("nusach codes and filter", () => {
  assert.deepEqual(["A", "NS", "Ari", "EM", "T", "Nusach Sefard", "Sephardi", undefined].map(mapShulGoNusach),
    ["ashkenaz", "sfard", "chabad", "sephardi", "temanim", "sfard", "sephardi", "custom"]);
  assert.equal(mapShulGoNusach({ code: "A", label: "Ashkenaz" }), "ashkenaz");
  assert.equal(buildShulGoGroups([shul], [minyan], { ...q, nusach: "sefard" })?.length, 0);
});
test("links outside ShulGo are dropped", () => {
  assert.equal(buildShulGoGroups([{ ...shul, url: "https://example.com/x" }], [], q)?.[0]?.sourceUrl, undefined);
});
test("a shul starred under GoDaven stays starred", () => {
  const favorite = { id: "123", shulName: "Cong. Example Shul", address: "12 Main St, Lakewood, NJ 08701, USA", nusach: "ashkenaz" };
  const [g] = linkFavorites(buildShulGoGroups([shul], [], q)!, [favorite]);
  assert.equal(isSavedShul(g!, new Set(["123"])), true);
  assert.equal(isSavedShul(linkFavorites([g!], [])[0]!, new Set(["999"])), false);
});
test("requests send the key as a header; a rate limit returns null for the fallback", async () => {
  const real = globalThis.fetch, warn = console.warn;
  console.warn = () => {};
  const seen: { url: string; key: string | null }[] = [];
  let status = 200;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, key: new Headers(init.headers).get("X-Api-Key") });
    return Response.json({ data: url.includes("/next") ? [minyan] : [shul], meta: {} }, { status });
  }) as typeof fetch;
  try {
    const result = await searchShulGo({ ...q, key: "test-key" });
    assert.equal(result?.groups[0]?.occurrences.length, 1);
    assert.equal(seen.length, 2);
    assert.ok(seen.every(s => s.key === "test-key" && !s.url.includes("test-key")));
    status = 429;
    assert.equal(await searchShulGo({ ...q, key: "test-key" }), null);
  } finally { globalThis.fetch = real; console.warn = warn; }
});
