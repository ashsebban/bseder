import test from "node:test";
import assert from "node:assert/strict";
import { searchGoDaven, type GoDavenSearch } from "../src/features/shuls/lib/godaven";
import type { SaveAnswer } from "../src/features/shuls/lib/shulgo";

type Answer = { status?: number; body?: unknown; stuck?: boolean };
const shul = (id: number, nusach = "Ashkenaz", lat = 40.09) => ({ id, name: `shul ${id}`, shul_nusach: nusach, formatted_address: "1 Main St", distance: 1, location_point: { coordinates: [-74.21, lat] } });
const time = (id: number) => ({ ...shul(id), type: "mincha", todays_time: "13:30:00" });

/** A pretend GoDaven. Tells how many requests came, and the most it had at once. */
async function withGoDaven(answer: (kind: "times" | "shuls", params: URLSearchParams) => Answer, run: (seen: { calls: string[]; most: number }, search: (extra?: Partial<GoDavenSearch>) => ReturnType<typeof searchGoDaven>) => Promise<void>) {
  const real = globalThis.fetch, warn = console.warn, seen = { calls: [] as string[], most: 0 }, saved = new Map<string, unknown>(), stuck: (() => void)[] = [];
  let open = 0;
  const save: SaveAnswer = async (load, key) => { const id = key.join("|"); if (!saved.has(id)) saved.set(id, await load()); return saved.get(id) as Awaited<ReturnType<typeof load>>; };
  console.warn = () => undefined;
  globalThis.fetch = (async (address: string) => {
    const url = new URL(address), kind = url.pathname.endsWith("/minyanim/search") ? "times" : "shuls";
    seen.calls.push(`${kind} ${url.searchParams.get("tefillah")} ${url.searchParams.get("pagenumber")}`);
    open += 1; seen.most = Math.max(seen.most, open);
    try {
      const { status = 200, body, stuck: hang } = answer(kind, url.searchParams);
      if (hang) await new Promise<void>((_, no) => stuck.push(() => no(new DOMException("too slow", "TimeoutError"))));
      await new Promise(r => setTimeout(r, 5));
      return new Response(JSON.stringify(body ?? {}), { status });
    } finally { open -= 1; }
  }) as typeof fetch;
  const search = (extra: Partial<GoDavenSearch> = {}) => searchGoDaven({ lat: 40.091, lng: -74.212, distance: 5, nusach: "", prayer: "mincha", day: 2, window: { start: "12:00", end: "23:59" }, today: "2026-12-29", tomorrow: false, ...extra }, save);
  try { await run(seen, search); } finally { stuck.forEach(end => end()); await new Promise(r => setTimeout(r, 30)); globalThis.fetch = real; console.warn = warn; }
}
const busy = (kind: "times" | "shuls", p: URLSearchParams): Answer => kind === "times"
  ? { body: { num_of_pages: 3, shuls: [time(Number(p.get("pagenumber")))] } }
  : { body: { num_of_pages: 15, shuls: [shul(100 + Number(p.get("pagenumber")))] } };

test("the Shabbos page's five searches at once share one list of shuls, and never crowd GoDaven", async () => {
  await withGoDaven(busy, async (seen, search) => {
    const all = await Promise.all(([["mincha", 5], ["maariv", 5], ["shacharit", 6], ["mincha", 6], ["maariv", 6]] as const).map(([prayer, day]) => search({ prayer, day })));
    assert.ok(all.every(r => r.times.length === 3 && !r.partial && !r.unavailable));
    assert.equal(all[0]!.nearby.length, 15);
    assert.equal(seen.calls.length, 5 * 3 + 15, "it used to be 5 × 18");
    assert.ok(seen.most <= 4, `${seen.most} at once`);
    seen.calls.length = 0;
    await search({ prayer: "mincha", day: 5 });
    await search({ lat: 40.0934, prayer: "shacharit", day: 5 }); // a neighbor
    assert.deepEqual(seen.calls.map(c => c.split(" ")[0]), ["times", "times", "times"], "only times nobody had asked for");
  });
});

test("times don't wait for a list of shuls that is stuck", async () => {
  await withGoDaven((kind, p) => kind === "shuls" ? { stuck: true } : busy(kind, p), async (_, search) => {
    const began = Date.now(), result = await search();
    assert.ok(Date.now() - began < 2500);
    assert.deepEqual([result.times.length, result.partial, result.unavailable, result.directoryLimited], [3, false, false, true]);
  });
});

test("a failure isn't kept, is said plainly, and doesn't start a pile of requests", async () => {
  let down = true;
  await withGoDaven((kind, p) => kind === "times" && down ? { status: 500 } : busy(kind, p), async (seen, search) => {
    const failed = await search();
    assert.deepEqual([failed.unavailable, failed.partial, failed.times.length], [true, true, 0]);
    assert.equal(failed.nearby.length, 15, "the shuls still show");
    assert.equal(seen.calls.filter(c => c.startsWith("times")).length, 2, "one more try, no more");
    down = false;
    assert.equal((await search()).times.length, 3);
  });
  await withGoDaven((kind, p) => kind === "times" && Number(p.get("pagenumber")) > 1 ? { status: 404 } : kind === "times" ? { body: { num_of_pages: 40, shuls: [time(1)] } } : busy(kind, p), async (seen, search) => {
    const some = await search();
    assert.deepEqual([some.times.length, some.partial, some.unavailable], [1, true, false]);
    assert.equal(seen.calls.filter(c => c.startsWith("times")).length, 5, "stops once a whole round fails, instead of asking for all 40");
  });
  await withGoDaven(() => ({ body: "<html>" }), async (_, search) => assert.equal((await search()).unavailable, true));
});

test("someone who left isn't worked for", async () => {
  const gone = new AbortController();
  await withGoDaven((kind, p) => { if (kind === "times") gone.abort(); return kind === "times" ? { body: { num_of_pages: 40, shuls: [time(Number(p.get("pagenumber")))] } } : busy(kind, p); }, async (seen, search) => {
    await search({ signal: gone.signal });
    assert.equal(seen.calls.filter(c => c.startsWith("times")).length, 1);
  });
});

test("one saved list, but distance and nusach are each person's own", async () => {
  const list = [shul(1), shul(2, "Sefard"), shul(3, "Ashkenaz", 40.13), { ...shul(4), name: null }, shul(1)];
  await withGoDaven(kind => ({ body: { num_of_pages: 1, shuls: kind === "shuls" ? list : [] } }), async (_, search) => {
    const ids = async (extra: Partial<GoDavenSearch>) => (await search(extra)).nearby.map(g => g.shulId);
    assert.deepEqual(await ids({}), ["1", "2", "3"]);
    assert.deepEqual(await ids({ distance: 1 }), ["1", "2"]);
    assert.deepEqual(await ids({ nusach: "sefard" }), ["2"]);
  });
});
