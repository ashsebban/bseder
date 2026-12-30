import test from "node:test";
import assert from "node:assert/strict";
import { describePage, areaCenter, buildShulGoGroups, mapShulGoNusach, searchShulGo, type SaveAnswer } from "../src/features/shuls/lib/shulgo";
import { isSavedShul, linkFavorites } from "../src/features/shuls/lib/consolidate-shuls";

const shul = { id: 7, name: "Example Shul", address: { street: "12 Main Street", city: "Lakewood", state: "NJ", zip: "08701" },
  location: { lat: 40.09, lng: -74.21 }, nusach: { code: "A", label: "Ashkenaz" }, url: "https://shulgo.com/shuls/example" };
const minyan = { tefillah: "maariv", starts_at: "2026-12-22T21:00:00-05:00", shul: { id: 7 } };
const q = { lat: 40.09, lng: -74.21, distance: 5, nusach: "", prayer: "maariv" as const, date: "2026-12-22", today: "2026-12-22", overnight: false, now: new Date("2026-12-23T01:30:00Z") };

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
test("people in the same area share one answer for the day; bad answers are never saved", async (t) => {
  const real = globalThis.fetch, warn = console.warn;
  console.warn = () => {};
  t.mock.timers.enable({ apis: ["Date"], now: q.now });
  const saved = new Map<string, unknown>();
  const save: SaveAnswer = async (load, key) => {
    const id = key.join("|");
    if (!saved.has(id)) saved.set(id, await load());
    return saved.get(id) as Awaited<ReturnType<typeof load>>;
  };
  let calls: string[] = [];
  let answer = () => new Response("<html>maintenance</html>", { status: 200 });
  const good = (url: string) => Response.json({ data: url.includes("/next") ? [minyan] : [shul] });
  let healthy = false;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push(url);
    assert.equal(new Headers(init.headers).get("X-Api-Key"), "test-key");
    assert.ok(!url.includes("test-key"));
    return healthy ? good(url) : answer();
  }) as typeof fetch;
  const search = (extra = {}) => searchShulGo({ ...q, key: "test-key", ...extra }, save);
  try {
    assert.equal(await search(), null, "an error page with status 200 falls back");
    assert.equal(saved.size, 0);
    healthy = true; calls = [];
    assert.equal(await search(), null);
    assert.equal(calls.length, 0, "paused right after a failure");
    t.mock.timers.tick(61_000);
    const both = await Promise.all([search(), search({ lat: 40.092, lng: -74.208, distance: 1 })]);
    assert.deepEqual(both.map(r => r?.groups[0]?.occurrences.length), [1, 1]);
    assert.equal(calls.length, 2, "two neighbors at once: one shul list, one set of times");
    assert.notEqual(both[0]!.groups[0]!.distanceMiles, both[1]!.groups[0]!.distanceMiles, "distance is still each person's own");
    t.mock.timers.tick(3 * 3600_000);
    await search();
    assert.equal(calls.length, 2, "kept through the day");
    await search({ today: "2026-12-23" });
    assert.equal(calls.length, 3, "times are asked for again on a new day, the shul list is not");
    healthy = false; answer = () => new Response("{}", { status: 429, headers: { "Retry-After": "600" } });
    assert.equal(await search({ prayer: "mincha" }), null);
    healthy = true; calls = [];
    t.mock.timers.tick(300_000);
    assert.equal(await search({ prayer: "mincha" }), null, "waits as long as ShulGo asks");
    assert.equal((await search())?.groups.length, 1, "saved answers still work while paused");
    assert.equal(calls.length, 0);
  } finally { globalThis.fetch = real; console.warn = warn; }
});
test("nearby points fall in the same area", () => {
  assert.deepEqual(areaCenter(40.7912, -73.9748), areaCenter(40.7934, -73.9712));
});

test("the log says what a web page from ShulGo is, without where anyone searched", () => {
  const page = "<html><head><title>One moment</title></head><body>captcha</body></html>";
  const words = describePage({ status: 202, url: "https://shulgo.com/check?lat=40.90&lng=-74.00", redirected: true, headers: new Headers({ server: "nginx" }) }, page);
  assert.equal(words, `a web page, HTTP 202, sent on to /check, titled "One moment", ${page.length} letters, server nginx, looks like a robot check`);
  assert.doesNotMatch(words, /40\.9|74/);
});
