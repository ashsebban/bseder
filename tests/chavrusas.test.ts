import { sefariaUrl } from "../src/features/chavrusas/lib/sefaria";
import test from "node:test";
import assert from "node:assert/strict";
import { convert, isZone, plannedDays, slotsIn } from "../src/features/chavrusas/lib/when";
import { beforeBookmark, bookmark, paceBy, detailsSchema, lengthText, MASECHTOS, masechtaTotal, progress, spanText, startedAt, upTo, type Session, type Unit } from "../src/features/chavrusas/lib/learning";

const NY = "America/New_York", JLM = "Asia/Jerusalem";
test("each person sees the time on their own clock, also when the clocks change", () => {
  assert.deepEqual(convert({ date: "2026-12-30", time: "20:00" }, NY, JLM), { date: "2026-12-31", time: "03:00" });
  assert.deepEqual(convert({ date: "2026-12-31", time: "03:00" }, JLM, NY), { date: "2026-12-30", time: "20:00" });
  assert.deepEqual(convert({ date: "2027-03-16", time: "13:00" }, NY, JLM), { date: "2027-03-16", time: "19:00" }, "America changes first, so for two weeks it's six hours");
  assert.deepEqual(convert({ date: "2027-03-14", time: "02:30" }, NY, NY), { date: "2027-03-14", time: "02:30" });
  assert.deepEqual(slotsIn([{ day: 6, time: "20:30" }, { day: 1, time: "09:00" }], NY, JLM, "2026-12-29"), [{ day: 0, time: "03:30" }, { day: 1, time: "16:00" }]);
  assert.deepEqual([isZone(NY), isZone("Mars/Base"), isZone(""), isZone(null)], [true, false, false, false]);
});
test("weekly times become days", () => {
  assert.deepEqual(plannedDays([{ day: 2, time: "20:00" }, { day: 0, time: "09:00" }], "2026-12-29", "2027-01-05"), [{ date: "2026-12-29", time: "20:00" }, { date: "2027-01-03", time: "09:00" }, { date: "2027-01-05", time: "20:00" }]);
});
test("how much there is in a masechta, and where you're up to", () => {
  assert.equal(masechtaTotal("Makkos", "daf"), 23);
  assert.equal(masechtaTotal("Makkos", "amud"), 46); // 2a to 24b
  assert.equal(masechtaTotal("Berachos", "amud"), 125); // 2a to 64a
  assert.equal(masechtaTotal("Tanya", "amud"), null);
  assert.deepEqual([0, 1, 2, 45, 46].map(n => upTo("Makkos", "amud", n)), ["2a", "2b", "3a", "24b", null]);
  assert.equal(upTo("Makkos", "daf", 7), "daf 9");
  for (const name of Object.keys(MASECHTOS)) assert.ok(masechtaTotal(name, "amud")! > 20, name);
});
const session = (date: string, amount: number | null, minutes = 45): Session => ({ id: date, date, time: "20:00", minutes, status: amount ? "done" : "planned", amount, theirs: null, ask: null });
test("the finish date goes by the plan at first, then by what really happens", () => {
  const c = { already: 10, total: 46, perSession: 2, slots: [{ day: 0, time: "20:00" }, { day: 2, time: "20:00" }], startsOn: "2026-12-29", sessions: [session("2026-12-29", 4), session("2027-01-03", null)] };
  const start = progress(c, "2026-12-29");
  assert.deepEqual([start.learned, start.left, start.times, start.minutes, start.finishesOn], [14, 32, 1, 45, "2027-02-23"]);
  const slow = progress({ ...c, sessions: [session("2027-02-01", 2), session("2027-02-08", 2)] }, "2027-02-10");
  assert.equal(slow.finishesOn, "2027-09-22", "one a week, not four");
  assert.equal(progress({ ...c, total: null }, "2026-12-29").finishesOn, null);
  assert.equal(progress({ ...c, sessions: [session("2026-12-29", 36)] }, "2026-12-29").left, 0);
  assert.deepEqual([lengthText(45), lengthText(60), lengthText(135)], ["45 min", "1 hour", "2 hours 15 min"]);
});
test("learning counts without moving ahead, and doesn't need anything to finish", () => {
  const c = { already: 0, total: 46, perSession: 2, slots: [{ day: 0, time: "20:00" }], startsOn: "2026-12-29", sessions: [session("2026-12-29", 2), { ...session("2027-01-03", null), status: "done" as const, amount: 0 }] };
  const p = progress(c, "2027-01-03");
  assert.deepEqual([p.times, p.minutes, p.learned], [2, 90, 2]);
  assert.equal(detailsSchema.safeParse({ partnerName: "David", subject: "Learning", unit: "session", perSession: 1, total: null, already: 0, slots: [{ day: 0, time: "20:00" }], minutes: 45 }).success, true);
});
test("a setup that makes no sense is refused", () => {
  const good = { partnerName: "David", subject: "Makkos", unit: "amud", perSession: 1, total: 46, already: 0, slots: [{ day: 0, time: "20:00" }], minutes: 45 };
  assert.equal(detailsSchema.safeParse(good).success, true);
  for (const bad of [{ partnerName: " " }, { unit: "constructor" }, { perSession: -1 }, { already: 46 }, { slots: [] }, { slots: [{ day: 0, time: "24:00" }] }, { slots: [{ day: 0, time: "20:00" }, { day: 0, time: "21:00" }] }, { minutes: 0 }, { unit: "session" }]) assert.equal(detailsSchema.safeParse({ ...good, ...bad }).success, false, JSON.stringify(bad));
});

test("bookmarks count only what has already been learned", () => {
  for (const [name, unit, place, n] of [
    ["Makkos", "amud", "2a", 0], ["Makkos", "amud", "24b", 45], ["Makkos", "daf", "9", 7],
    ["My sefer", "page", "38", 37], ["Kitzur", "siman", "15", 14],
  ] as const) {
    assert.equal(beforeBookmark(name, unit, place), n);
    assert.equal(bookmark(name, unit, n), place);
  }
  assert.equal(beforeBookmark("Makkos", "amud", "1b"), null);
  assert.equal(beforeBookmark("Custom", "page", "7b"), null);
});

test("finish date includes the last meeting and excludes times that have passed", () => {
  const slots = [{ day: 2, time: "20:00" }, { day: 4, time: "12:00" }];
  const now = { date: "2026-12-29", time: "21:00" };
  assert.equal(paceBy(slots, now, now.date, 35), null);
  assert.equal(paceBy(slots, now, "2027-01-05", 35), 18);
  assert.equal(paceBy(slots, { ...now, time: "19:00" }, "2027-01-05", 35), 12);
});

test("a missed amount can be made up later, and unpaced meetings have no debt", () => {
  const c = { partnerName: "David", subject: "Custom", unit: "siman", already: 2, total: 12, minutes: 45, perSession: 3,
    slots: [{ day: 2, time: "12:00" }], startsOn: "2026-12-29", sessions: [session("2026-12-29", null)] };
  assert.equal(progress(c, "2027-01-02").catchUp, 3);
  const extra = { ...session("2026-12-30", 2), extra: true };
  assert.equal(progress({ ...c, sessions: [...c.sessions, extra] }, "2027-01-02").catchUp, 1);
  assert.equal(detailsSchema.safeParse({ ...c, perSession: 0 }).success, true);
  const result = progress({ ...c, perSession: 0, sessions: [...c.sessions, extra] }, "2027-01-02");
  assert.deepEqual([result.learned, result.catchUp, result.finishesOn], [4, 0, null]);
});

test("what was covered is named by its place, in order of day", () => {
  assert.equal(spanText("Makkos", "amud", 0, 1), "2a"); assert.equal(spanText("Makkos", "amud", 15, 3), "9b to 10b");
  assert.equal(spanText("Makkos", "daf", 3, 1), "daf 5"); assert.equal(spanText("Makkos", "daf", 3, 3), "daf 5 to 7");
  assert.equal(spanText("Tanya", "perek", 2, 1), "perek 3"); assert.equal(spanText("Tanya", "perek", 2, 3), "perakim 3 to 5");
  const at = (id: string, date: string, amount: number | null, status: Session["status"] = "done"): Session => ({ id, date, time: "20:00", minutes: 45, status, amount, theirs: null, ask: null });
  const began = startedAt({ already: 4, sessions: [at("later", "2026-12-20", 2), at("first", "2026-12-10", 3), at("chazarah", "2026-12-15", 0), at("skipped", "2026-12-16", null, "skipped")] });
  assert.deepEqual([...began], [["first", 4], ["later", 7]]);
});

test("where they're holding opens on Sefaria, when Sefaria has it", () => {
  const lengths = { mishnah: { Berakhot: [5, 8, 6, 7, 5, 8, 5, 8, 5], Makkot: [10, 8, 16], Avot: [18, 16, 18, 22, 23, 11], Taanit: [7, 10, 9, 8] }, tanach: { Genesis: 50, "I Samuel": 31, Nachum: 3 } };
  type Place = [subject: string, unit: Unit, covered: number];
  const at = (...place: Place) => sefariaUrl(...place, lengths)?.replace("https://www.sefaria.org/", "") ?? null;
  assert.equal(at("Makkos", "amud", 18), "Makkot.11a?lang=bi"); assert.equal(at("Bava Basra", "daf", 3), "Bava_Batra.5a?lang=bi");
  assert.equal(at("Mishnah Makkot", "perek", 1), "Mishnah_Makkot.2?lang=bi"); assert.equal(at("Mishnah Berakhot", "mishna", 6), "Mishnah_Berakhot.2.2?lang=bi");
  assert.equal(at("Mishnah Avot", "perek", 0), "Pirkei_Avot.1?lang=bi"); assert.equal(at("Mishnah Taanit", "perek", 0), "Mishnah_Ta'anit.1?lang=bi");
  assert.equal(at("I Samuel", "perek", 2), "I_Samuel.3?lang=bi"); assert.equal(at("Nachum", "perek", 0), "Nahum.1?lang=bi");
  assert.equal(at("Tanya · Likkutei Amarim", "perek", 2), "Tanya%2C_Part_I%3B_Likkutei_Amarim.3?lang=bi");
  assert.equal(at("Mishnah Berurah", "siman", 13), "Shulchan_Arukh%2C_Orach_Chayim.14?lang=bi&with=Mishnah_Berurah");
  const nowhere: Place[] = [["Chofetz Chaim", "page", 4], ["My own sefer", "perek", 1], ["Learning", "session", 3], ["Genesis", "page", 1], ["Mishnah Makkot", "perek", 9], ["constructor", "perek", 0]];
  for (const none of nowhere) assert.equal(at(...none), null, none[0]);
  for (const name of Object.keys(MASECHTOS)) assert.ok(at(name, "amud", 0), name);
});
