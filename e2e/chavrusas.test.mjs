// Browser test: two people in different countries learn together, from setting it up to the siyum.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const PASSWORD = "first-password-123";
let app, db, browser;
before(async () => { app = await startApp(); db = app.db; browser = await chromium.launch(); });
after(async () => { await browser?.close(); await app?.stop(); });
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.assignment.deleteMany({});
  await db.goal.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.user.deleteMany({});
});
async function person(name, timezoneId) {
  const user = await db.user.create({ data: { email: name.toLowerCase() + "@example.test", displayName: name, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender: "male", locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId })).newPage();
  return { user, page };
}
async function signIn(page, name) {
  await page.fill('input[type="email"]', name.toLowerCase() + "@example.test");
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
}
async function signedIn(name, zone) {
  const who = await person(name, zone);
  await who.page.goto(BASE + "/auth/sign-in");
  await signIn(who.page, name);
  await who.page.waitForURL(/\/planner/, { timeout: 15000 });
  return who;
}
const act = (page, body) => page.evaluate(async (body) => { const r = await fetch("/api/chavrusas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; }, body);
const read = (page, path = "/api/chavrusas") => page.evaluate(async (path) => (await fetch(path)).json(), path);
const zone = "America/New_York", days = [0, 1, 2, 3, 4, 5, 6].map(day => ({ day, time: "20:00" }));
const details = { partnerName: "Dovid", subject: "Makkos", unit: "amud", perSession: 2, total: 46, already: 0, slots: days, minutes: 45 };
async function until(check, what) {
  for (let i = 0; i < 60; i += 1) { if (await check()) return; await new Promise(r => setTimeout(r, 250)); }
  assert.fail(what);
}

test("setting up a chavrusa puts it on the calendar and in goals, and it can be logged", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Asher", zone);
  await page.goto(BASE + "/chavrusas");
  await page.getByRole("button", { name: "Set up a chavrusa" }).click();
  await page.getByLabel("Search people").fill("Dovid");
  await page.getByRole("button", { name: /^Add Dovid/ }).click();
  await page.getByLabel("Type of learning").selectOption("Talmud Bavli");
  await page.getByLabel("Learning", { exact: true }).selectOption("Makkos");
  await page.getByLabel("Pace", { exact: true }).selectOption("amount");
  assert.equal(await page.getByLabel("How many amudim in all").inputValue(), "46");
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByText("Pick at least one day.").waitFor();
  for (const day of ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Shabbos"]) await page.getByRole("button", { name: day, exact: true }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByRole("button", { name: /^Dovid Makkos/ }).click();
  await page.getByText("Every day at 8pm").waitFor();

  const goal = await db.goal.findFirstOrThrow({ where: { userId: user.id } });
  assert.deepEqual([goal.title, goal.cadence, goal.target, goal.targetUnit, goal.totalTarget], ["Makkos with Dovid", "weekly", 7, "amudim", 46]);
  const planned = await db.assignment.findMany({ where: { userId: user.id, deletedAt: null } });
  assert.ok(planned.length >= 28 && planned.every(a => a.scheduledTime === "20:00" && a.durationMins === 45), "four weeks are on the calendar");

  await page.getByRole("button", { name: "Add a time we learned" }).click();
  await page.getByRole("button", { name: "One more" }).click();
  await page.getByText("That brings you to 3a.").waitFor();
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("2 of 46 amudim").waitFor();
  await page.getByText(/At this pace/).waitFor();

  // Learning without moving ahead counts as a time, and the place stays.
  await page.getByRole("button", { name: "Add a time we learned" }).click();
  await page.getByRole("button", { name: "Just learned" }).click();
  await page.getByLabel("Minutes").fill("30");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("2 times · 1 hour 15 min").waitFor();
  await page.getByText("2 of 46 amudim").waitFor();
  await page.getByRole("button", { name: /: 2a to 2b$/ }).waitFor();
  assert.equal(await page.getByRole("link", { name: /3a.*Open on Sefaria/ }).getAttribute("href"), "https://www.sefaria.org/Makkot.3a?lang=bi");

  // The browser and server can be on different days. Check a scheduled session.
  const sessionDate = planned.map(a => a.date.toISOString().slice(0, 10)).sort()[1];
  await page.goto(BASE + "/planner?view=day&date=" + sessionDate);
  await page.getByText("Makkos with Dovid").filter({ visible: true }).first().waitFor({ timeout: 20000 });
  await page.goto(BASE + "/goals");
  await page.getByText("Makkos with Dovid").filter({ visible: true }).first().waitFor({ timeout: 20000 });
  assert.equal(await db.assignment.count({ where: { userId: user.id, deletedAt: null } }), planned.length + 2, "opening the calendar and goals changes nothing");

  // Last, because a skipped session leaves the calendar.
  await page.goto(BASE + "/chavrusas");
  await page.getByRole("button", { name: /^Dovid Makkos/ }).click();
  await page.getByRole("button", { name: "Can’t make it?" }).click();
  await page.getByRole("button", { name: /^Skip / }).click();
  await until(async () => await db.chavrusaSession.count({ where: { status: "skipped" } }) === 1, "it was skipped");
});

test("just learning together has nothing to finish, and can become something to finish", { timeout: 60000 }, async () => {
  const { page, user } = await signedIn("Asher", zone);
  await page.goto(BASE + "/chavrusas");
  await page.getByRole("button", { name: "Set up a chavrusa" }).click();
  await page.getByLabel("Search people").fill("Dovid");
  await page.getByRole("button", { name: /^Add Dovid/ }).click();
  await page.getByRole("button", { name: "Tue", exact: true }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByRole("button", { name: /^Dovid Learning/ }).click();
  await page.getByRole("button", { name: "Add a time we learned" }).click();
  await page.getByLabel("Minutes").fill("60");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByText("1 time · 1 hour").waitFor();
  assert.equal(await page.getByRole("button", { name: "We finished it" }).count(), 0);
  const goal = await db.goal.findFirstOrThrow({ where: { userId: user.id } });
  assert.deepEqual([goal.title, goal.target, goal.targetUnit], ["Learning with Dovid", 1, "sessions"]);
  const [{ id }] = (await read(page)).chavrusas;
  assert.equal((await act(page, { action: "edit", id, details })).status, 200);
  const [now] = (await read(page)).chavrusas;
  assert.deepEqual(now.sessions.filter(s => s.status === "done").map(s => [s.amount, s.minutes]), [[0, 60]], "the time stays, and isn't counted as an amud");
});

test("a chavrusa in Jerusalem joins, both stay in step, and it ends in a siyum", { timeout: 180000 }, async () => {
  const asher = await signedIn("Asher", zone), dovid = await person("Dovid", "Asia/Jerusalem"), stranger = await signedIn("Someone", "UTC");
  const { body: { chavrusas: [made] } } = await act(asher.page, { action: "create", zone, details });
  const { id } = made, { body: { token } } = await act(asher.page, { action: "invite", id });
  assert.equal(await db.chavrusa.count({ where: { inviteHash: token } }), 0, "the link itself isn't stored");

  await dovid.page.goto(BASE + "/chavrusas/join#" + token);
  await dovid.page.waitForFunction(() => !location.hash, null, { timeout: 15000 });
  await dovid.page.getByRole("link", { name: "I have one, sign in" }).click();
  await signIn(dovid.page, "Dovid");
  await dovid.page.getByRole("heading", { name: "Learn Makkos with Asher" }).waitFor();
  await dovid.page.getByText(/Every day at 3am, your time/).waitFor();
  await dovid.page.getByRole("button", { name: "Join" }).click();
  await dovid.page.waitForURL(/\/chavrusas$/);
  await dovid.page.getByRole("button", { name: /^Asher Makkos/ }).click();
  await dovid.page.getByText(/8pm for Asher/).first().waitFor();
  assert.equal((await db.goal.findFirstOrThrow({ where: { userId: dovid.user.id } })).title, "Makkos with Asher");
  const slots = (userId) => db.assignment.findMany({ where: { userId, deletedAt: null, clientId: { startsWith: "chavrusa-s-" } }, orderBy: { date: "asc" } });
  const [his, mine] = [await slots(dovid.user.id), await slots(asher.user.id)];
  assert.deepEqual([his.length, his[0].scheduledTime], [mine.length, "03:00"]);
  assert.equal((await act(stranger.page, { action: "join", zone, token })).status, 404, "the link works once");
  assert.equal((await act(stranger.page, { action: "leave", id })).status, 404, "a stranger can't touch it");
  assert.deepEqual((await read(stranger.page)).chavrusas, []);

  // Dovid ticks one on his own calendar, the way his device saves it. It counts for both.
  const session = made.sessions.at(-3);
  const saved = await dovid.page.evaluate(async (clientId) => {
    const { assignments, revision } = await (await fetch("/api/assignments")).json();
    const next = assignments.map(a => a.id === clientId ? { ...a, completed: true, targetAmount: 3, completedAt: "03:30" } : a);
    return (await fetch("/api/assignments", { method: "PUT", headers: { "Content-Type": "application/json", "X-Sync-Revision": revision }, body: JSON.stringify({ assignments: next }) })).status;
  }, "chavrusa-s-" + session.id);
  assert.equal(saved, 200);
  const at = (userId) => db.assignment.findFirstOrThrow({ where: { userId, clientId: "chavrusa-s-" + session.id } });
  const asherRow = await at(asher.user.id);
  assert.deepEqual([asherRow.completed, asherRow.targetAmount, asherRow.scheduledTime], [true, 3, "20:00"]);

  // Asher asks to move one. Dovid sees a dot in the menu and says yes.
  const next = (await read(asher.page)).chavrusas[0].sessions.find(s => s.status === "planned" && s.date > session.date);
  const target = made.sessions.at(-1).date;
  assert.equal((await act(asher.page, { action: "move", id, sessionId: next.id, when: { date: target, time: "21:30" } })).status, 200);
  assert.equal((await act(asher.page, { action: "answer", id, sessionId: next.id, yes: true })).status, 403, "he can't answer himself");
  assert.equal((await db.chavrusaSession.findUniqueOrThrow({ where: { id: next.id } })).time, "20:00", "nothing moves yet");
  await dovid.page.goto(BASE + "/chavrusas");
  await dovid.page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: /^More/ }).getByText("Someone is waiting for your answer").waitFor({ state: "attached" });
  await dovid.page.getByRole("button", { name: /Asked to move a session/ }).click();
  await dovid.page.getByRole("button", { name: "That works" }).click();
  await until(async () => (await db.chavrusaSession.findUniqueOrThrow({ where: { id: next.id } })).time === "21:30", "it moved");
  const moved = await db.assignment.findFirstOrThrow({ where: { userId: dovid.user.id, clientId: "chavrusa-s-" + next.id } });
  assert.equal(moved.scheduledTime, "04:30");

  // They finish, and set a siyum.
  await act(asher.page, { action: "add", id, when: { date: made.startsOn, time: "09:00" }, minutes: 60, amount: 43 });
  await asher.page.goto(BASE + "/chavrusas?with=" + id);
  await asher.page.getByText("You finished Makkos! Mazel tov!").waitFor();
  await asher.page.getByRole("button", { name: "Make a siyum" }).click();
  await asher.page.getByRole("region", { name: "Siyum" }).getByText("You and Dovid").waitFor();
  assert.equal(await db.assignment.count({ where: { userId: dovid.user.id, deletedAt: null, completed: false, date: { gt: new Date(Date.now() + 86_400_000 * 2) } } }), 0, "nothing is left ahead");
  await asher.page.getByRole("button", { name: "Set a time for the siyum" }).click();
  await asher.page.getByLabel("Time", { exact: true }).fill("19:00");
  await asher.page.getByRole("button", { name: "Put it on the calendar" }).click();
  await until(async () => await db.goal.count({ where: { title: "Siyum on Makkos with Asher", userId: dovid.user.id } }) === 1, "the siyum is on his calendar");

  // Asher leaves. Dovid keeps the record.
  await act(asher.page, { action: "leave", id });
  assert.deepEqual((await read(asher.page)).chavrusas, []);
  const [kept] = (await read(dovid.page)).chavrusas;
  assert.deepEqual([kept.name, kept.joined, kept.status, kept.sessions.filter(s => s.status === "done").length], ["Asher", false, "finished", 2]);
});

test("Discover opens custom learning and weekly attendance stays separate from simanim", { timeout: 90000 }, async () => {
  const { page, user } = await signedIn("Asher", zone);
  await page.goto(BASE + "/goals");
  await page.getByRole("button", { name: "Discover", exact: true }).click();
  await page.getByRole("button", { name: "Learning", exact: true }).click();
  await page.getByRole("button", { name: "Add Mishnah Yomis" }).click();
  await until(async () => await db.goal.count({ where: { userId: user.id, programKey: "mishnaYomi" } }), "saved the learning cycle");
  await page.getByRole("link", { name: /Set up a chavrusa/ }).click();
  await page.getByLabel("Search people").fill("Levi");
  await page.getByRole("button", { name: /^Add Levi/ }).click();
  await page.getByLabel("Type of learning").selectOption("custom");
  await page.getByLabel("Sefer or topic").fill("My sefer");
  await page.getByLabel("Counted in", { exact: true }).selectOption("siman");
  await page.getByLabel("Starting siman").fill("14");
  await page.getByRole("button", { name: "Tue", exact: true }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByRole("button", { name: /^Levi My sefer/ }).click();
  await page.getByRole("button", { name: "Add a time we learned" }).click();
  await page.getByLabel("Learned through").fill("18");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("region", { name: "Where you’re holding" }).getByText("siman 19").waitFor();
  const goal = await db.goal.findFirstOrThrow({ where: { userId: user.id, title: "My sefer with Levi" } });
  assert.deepEqual([goal.target, goal.targetUnit], [1, "sessions"]);
  const logged = await db.assignment.findFirstOrThrow({ where: { goalId: goal.id, completed: true } });
  assert.equal(logged.targetAmount, 1);
  const [c] = (await read(page)).chavrusas;
  assert.equal(c.sessions.find(s => s.status === "done").amount, 5);
  await page.goto(BASE + "/goals");
  await page.locator('a[href^="https://www.sefaria.org/Mishnah_"], a[href^="https://www.sefaria.org/Pirkei_Avot."]').first().waitFor();
  await page.getByRole("link", { name: "View learning progress" }).click();
  await page.getByRole("region", { name: "Where you’re holding" }).getByText("siman 19").waitFor();
});

// Browsers under test have no on-screen keyboard, so this stands in for an iPhone's: it leaves a smaller part of the screen,
// and slides the screen to the tapped box and back without saying when it's done.
test("in a sheet, the box being typed in stays above a phone's keyboard", { timeout: 60000 }, async () => {
  const { page } = await signedIn("Asher", zone);
  await page.addInitScript(() => {
    const view = new EventTarget();
    let up = false, slid = 0;
    Object.defineProperties(view, { height: { get: () => up ? 353 : window.innerHeight }, width: { get: () => window.innerWidth }, offsetTop: { get: () => slid }, offsetLeft: { value: 0 }, scale: { value: 1 } });
    Object.defineProperty(window, "visualViewport", { value: view });
    window.keyboard = (next) => { up = next; slid = next ? 146 : 0; view.dispatchEvent(new Event("resize")); setTimeout(() => { slid = 0; }, 600); };
  });
  await page.goto(BASE + "/chavrusas");
  await page.getByRole("button", { name: "Set up a chavrusa" }).click();
  await page.getByLabel("Search people").fill("Dovid");
  await page.getByRole("button", { name: /^Add Dovid/ }).click();
  const sheet = page.getByRole("dialog"), title = sheet.getByRole("heading", { name: "New chavrusa" });
  await sheet.getByLabel("Sefer or topic").focus();
  await page.evaluate(() => window.keyboard(true));
  await page.waitForTimeout(1500);
  const box = await sheet.getByLabel("Sefer or topic").boundingBox(), bar = await title.boundingBox();
  assert.ok(box.y >= bar.y + bar.height && box.y + box.height <= 353, JSON.stringify([bar, box]));
  // The button scrolls with the rest while typing, and is pinned at the bottom after.
  await page.evaluate(() => window.keyboard(false));
  await page.waitForTimeout(1500);
  const save = await sheet.getByRole("button", { name: "Set it up" }).boundingBox();
  assert.ok(save.y > 700 && save.y + save.height <= 844, JSON.stringify(save));
});
