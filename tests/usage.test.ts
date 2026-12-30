import { test } from "node:test";
import assert from "node:assert/strict";
import { dayStart, daysBefore, usageDay } from "../src/features/usage/lib/days";
import { didFail, isOurselves, isPrivate, serviceAt } from "../src/features/usage/lib/names";
import { channel } from "node:diagnostics_channel";
import { crashInWords } from "../src/features/usage/lib/crashes";
import { watchServices } from "../src/features/usage/server/watch-services";
import { sizeText, summarize, timeText, warnings, yesterday, type CountRow } from "../src/features/usage/lib/summary";

const row = (day: string, kind: string, name: string, calls: number, more: Partial<CountRow> = {}): CountRow => ({ day, kind, name, calls, failed: 0, totalMs: 0, bytes: 0, ...more });

test("a day begins at midnight in New York, in summer and in winter", () => {
  for (const [day, start] of [["2026-12-29", "2026-12-29T05:00:00.000Z"], ["2026-07-01", "2026-07-01T04:00:00.000Z"], ["2026-03-08", "2026-03-08T05:00:00.000Z"], ["2026-11-01", "2026-11-01T04:00:00.000Z"]] as const) {
    const at = dayStart(day);
    assert.equal(at.toISOString(), start);
    assert.equal(usageDay(at), day);
    assert.equal(usageDay(new Date(at.getTime() - 1)), daysBefore(day, 1));
  }
});

test("nothing about mikvahs is ever counted, and services are known by their address", () => {
  for (const name of ["mikvahs", "mikvah details", "/mikvahs", "www.mikvah.org"]) assert.ok(isPrivate(name));
  assert.equal(serviceAt("www.mikvah.org"), null);
  assert.equal(serviceAt("www.godaven.com"), "GoDaven");
  assert.equal(serviceAt("api.mapbox.com"), "Mapbox");
  assert.equal(serviceAt("notshulgo.com"), "Other");
});

test("the app's requests to itself aren't an outside service", () => {
  const ours = (url: string, site?: string) => isOurselves(new URL(url), "3000", site);
  assert.equal(ours("http://localhost:3000"), true);
  assert.equal(ours("http://[::1]:3000"), true);
  assert.equal(ours("http://127.0.0.1:4000"), false);
  assert.equal(ours("https://beseder.example", "https://beseder.example"), true);
  assert.equal(ours("https://shulgo.com", "https://beseder.example"), false);
  assert.equal(ours("https://shulgo.com"), false);
});

test("a web page instead of data is a failure, even when it says it went well", () => {
  assert.equal(didFail(200, ["Content-Type", "application/json"]), false);
  assert.equal(didFail(200, ["date", "x", "content-type", "text/html; charset=utf-8"]), true);
  assert.equal(didFail(429, []), true);
  // HTTP/2 gives an object instead of a list.
  assert.equal(didFail(200, { "content-type": "application/json", "set-cookie": ["a", "b"] }), false);
  assert.equal(didFail(200, { "content-type": "text/html" }), true);
  assert.equal(didFail(200, null), false);
  assert.equal(didFail(204), false);
});

test("requests are counted over HTTP/1 and HTTP/2, and a surprise from Node never gets out", () => {
  const seen: string[] = [], escaped: unknown[] = [], warn = console.warn;
  console.warn = () => undefined;
  const caught = (error: unknown) => escaped.push(error);
  process.on("uncaughtException", caught); // where Node sends an error from a listener
  try {
    watchServices((_, name, { failed }) => seen.push(`${name} ${failed ? "failed" : "worked"}`));
    const send = (origin: string, event: string, more: object) => {
      const request = { origin };
      channel("undici:request:create").publish({ request });
      channel(`undici:request:${event}`).publish({ request, ...more });
      channel("undici:request:error").publish({ request, error: new Error("late") }); // counts once
    };
    send("https://www.godaven.com", "headers", { response: { statusCode: 200, headers: [Buffer.from("Content-Type"), Buffer.from("application/json")] } });
    send("https://shulgo.com", "headers", { response: { statusCode: 200, headers: { "content-type": "application/json" } } });
    send("https://shulgo.com", "headers", { response: { statusCode: 200, headers: { "content-type": "text/html" } } });
    send("https://api.open-meteo.com", "error", {});
    channel("undici:request:headers").publish({ request: null, response: null });
    channel("undici:request:create").publish(undefined);
  } finally { console.warn = warn; }
  assert.deepEqual(seen, ["GoDaven worked", "ShulGo worked", "ShulGo failed", "Open-Meteo failed"]);
  return new Promise<void>(done => setImmediate(() => { process.off("uncaughtException", caught); assert.deepEqual(escaped, []); done(); }));
});

test("totals, averages and days cover just the days asked for", () => {
  const rows = [
    row("2026-12-31", "call", "api/goals GET", 10, { totalMs: 1000, bytes: 5000 }), row("2026-12-31", "call", "api/goals PUT", 5, { totalMs: 4000, failed: 1 }),
    row("2026-12-28", "call", "api/goals GET", 5, { totalMs: 500 }), row("2026-12-20", "call", "api/new GET", 100),
    row("2026-12-31", "people", "active", 3), row("2026-12-31", "service", "ShulGo", 2), row("2026-12-02", "service", "Mapbox", 50), row("2026-11-30", "service", "Mapbox", 999),
    row("2026-12-28", "size", "database", 0, { bytes: 100 }), row("2026-12-31", "size", "database", 0, { bytes: 300 }),
  ];
  const week = summarize(rows, "2026-12-31", 7);
  assert.equal(week.calls.total, 20); assert.equal(week.calls.failed, 1); assert.equal(week.calls.ms, 275);
  assert.deepEqual(week.calls.list.map(c => [c.name, c.calls, c.ms]), [["Loading goals", 15, 100], ["Saving goals", 5, 800]]);
  assert.deepEqual(week.calls.perDay.map(d => d.value), [0, 0, 0, 5, 0, 0, 15]);
  assert.equal(week.peoplePerDay.at(-1)!.value, 3);
  assert.equal(week.startedOn, null);
  // A monthly limit counts this calendar month, whatever days are showing.
  assert.equal(week.services.find(s => s.name === "Mapbox")!.limit!.used, 50);
  assert.equal(week.services.some(s => s.name === "GoDaven"), false);
  assert.deepEqual(week.sizeBefore, { day: "2026-12-28", bytes: 100 });
  const month = summarize(rows, "2026-12-31", 30);
  assert.equal(month.calls.total, 120); assert.equal(month.startedOn, "2026-12-20");
  assert.equal(month.calls.list[0]!.name, "api/new GET");
  assert.equal(summarize([], "2026-12-31", 7).calls.ms, 0);
  // On the first day, even "today" isn't the whole day.
  assert.equal(summarize([row("2026-12-31", "call", "api/goals GET", 1)], "2026-12-31", 1).startedOn, "2026-12-31");
  assert.equal(summarize(rows, "2026-12-31", 1).startedOn, null);
});

test("warnings: a service that keeps failing, one near its limit, and anything of ours that broke", () => {
  const day = "2026-12-31";
  assert.deepEqual(warnings([row(day, "call", "api/goals GET", 9), row(day, "service", "ShulGo", 100, { failed: 2 }), row("2026-12-30", "call", "api/goals GET", 9, { failed: 9 })], day), []);
  assert.deepEqual(warnings([row(day, "service", "ShulGo", 1600, { failed: 1000 }), row(day, "call", "api/goals PUT", 9, { failed: 1 })], day),
    [{ text: "ShulGo failed 1000 of 1600 times today.", where: "services" }, { text: "ShulGo has had 1,600 of its 2,000 free requests today.", where: "services" }, { text: "“Saving goals” failed once today.", where: "log" }]);
  assert.deepEqual(warnings([row("2026-12-01", "service", "Mapbox", 9000)], day), [{ text: "Mapbox has had 9,000 of its 10,000 free requests this month.", where: "services" }]);
  assert.deepEqual(yesterday([row("2026-12-30", "call", "api/goals GET", 9, { failed: 2 }), row("2026-12-30", "people", "active", 4), row(day, "call", "api/goals GET", 1)], day), { people: 4, calls: 9, failed: 2 });
  assert.equal(yesterday([row(day, "call", "api/goals GET", 1)], day), null, "not counted isn't the same as none");
});

test("sizes and times read the way people say them", () => {
  assert.deepEqual([0, 999, 1500, 999_499, 999_500, 9_940_000, 327_669_000, 5e9].map(sizeText), ["0 bytes", "999 bytes", "2 KB", "999 KB", "1.0 MB", "9.9 MB", "328 MB", "5.0 GB"]);
  assert.deepEqual([12.4, 999, 1240].map(timeText), ["12 ms", "999 ms", "1.2 s"]);
});

test("a crash reads as words, and keeps the code for whoever fixes it", () => {
  assert.deepEqual(crashInWords("api/assignments PUT: PrismaClientKnownRequestError P2024"), { where: "Saving the calendar", what: "The database was too busy", code: "PrismaClientKnownRequestError P2024" });
  assert.deepEqual(crashInWords("/shabbos/parsha/[slug]: TypeError"), { where: "/shabbos/parsha/[slug]", what: "A mistake in our code", code: "TypeError" });
  assert.equal(crashInWords("api/goals GET: Whatever").what, "Something went wrong");
});
