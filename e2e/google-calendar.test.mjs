// Browser test: connecting Google Calendar, against a pretend Google that runs only for this test.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const PASSWORD = "first-password-123";
const READ = "https://www.googleapis.com/auth/calendar.events.readonly https://www.googleapis.com/auth/calendar.calendarlist.readonly";
const PLANS = READ + " https://www.googleapis.com/auth/calendar.app.created";
let app, db, browser, google;
let grant, ended, revoked, asked, ours; // how the pretend Google behaves, and what it saw

before(async () => {
  google = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    let body = ""; for await (const part of req) body += part;
    const form = new URLSearchParams(body), json = (data, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data)); };
    if (url.pathname === "/authorize") {
      asked = Object.fromEntries(url.searchParams);
      const back = new URL(asked.redirect_uri);
      back.searchParams.set("state", asked.state);
      back.searchParams.set(grant ? "code" : "error", grant ? "one-time" : "access_denied");
      res.writeHead(302, { Location: back.href }); return res.end();
    }
    if (url.pathname === "/token") {
      if (form.get("grant_type") === "authorization_code") return json({ access_token: "short", expires_in: 1, refresh_token: "lasting-key", scope: grant });
      return ended ? json({ error: "invalid_grant" }, 400) : json({ access_token: "short", expires_in: 1 });
    }
    if (url.pathname === "/revoke") { revoked.push(form.get("token")); return json({}); }
    if (req.headers.authorization !== "Bearer short") return json({}, 401);
    // The calendar Beseder makes. Google keeps deleted events' ids, so using one again is a 409.
    if (url.pathname === "/calendar/v3/calendars" && req.method === "POST") { ours = { ...JSON.parse(body), events: new Map() }; return json({ id: "ours" }); }
    if (url.pathname.startsWith("/calendar/v3/calendars/ours")) {
      if (!ours) return json({}, 404);
      const id = url.pathname.split("/events/")[1], data = body && JSON.parse(body);
      if (req.method === "DELETE") { if (id) ours.events.get(id).status = "cancelled"; else ours = null; return json({}); }
      if (req.method === "POST") { if (ours.events.has(data.id)) return json({}, 409); ours.events.set(data.id, data); return json(data); }
      if (req.method === "PUT") { ours.events.set(id, { ...data, id }); return json({}); }
      return json(url.pathname.endsWith("/events") ? { items: live() } : { id: "ours" });
    }
    if (req.method !== "GET") return json({}, 403); // their own calendars can't be changed
    if (url.pathname.endsWith("/calendarList")) return json({ items: [
      ...(ours ? [{ id: "ours", summary: "Beseder", description: ours.description, accessRole: "owner", selected: true }] : []),
      { id: "me@example.test", summary: "Family", selected: true, primary: true, backgroundColor: "#a142f4" }, { id: "work", summary: "Work", selected: true }, { id: "off", summary: "Unticked" }] });
    const noon = new Date(new Date(url.searchParams.get("timeMin")).getTime() + 12 * 3600e3);
    const event = (id, summary) => ({ id, summary, start: { dateTime: noon.toISOString() }, end: { dateTime: new Date(noon.getTime() + 3600e3).toISOString() } });
    return json({ items: [url.pathname.includes("work") ? event("w", "Team meeting") : event("f", "Pick up the twins")] });
  });
  await new Promise((resolve) => google.listen(0, "127.0.0.1", resolve));
  Object.assign(process.env, { GOOGLE_CALENDAR_TEST_ORIGIN: `http://127.0.0.1:${google.address().port}`, GOOGLE_CALENDAR_CLIENT_ID: "test", GOOGLE_CALENDAR_CLIENT_SECRET: "test" });
  app = await startApp(); db = app.db; browser = await chromium.launch();
});
after(async () => { await browser?.close(); await app?.stop(); google?.closeAllConnections(); google?.close(); });
beforeEach(async () => {
  grant = READ; ended = false; revoked = []; asked = null; ours = null;
  await db.authRateBucket.deleteMany({});
  await db.user.deleteMany({});
});
async function signedIn(email = "sam@example.test") {
  const user = await db.user.create({ data: { email, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return { page, user };
}
async function connect(page, says) {
  await page.goto(BASE + "/settings?tab=calendar");
  await page.getByRole("button", { name: "Connect Google Calendar" }).click();
  await page.getByText(says).waitFor({ timeout: 15000 });
}
const live = () => [...(ours?.events.values() ?? [])].filter(e => e.status !== "cancelled");
async function until(what, check) { for (let i = 0; i < 80; i++) { if (await check()) return; await new Promise(r => setTimeout(r, 125)); } assert.fail(what); }
const links = (user) => db.googleCalendarLink.findMany({ where: { userId: user.id } });

test("connect, see events by day and week, hide a calendar, disconnect", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn();
  await connect(page, "Connected.");
  assert.equal(asked.scope, READ, "asks only to look");
  assert.equal((await links(user))[0].refreshToken.includes("lasting-key"), false, "the key is stored encrypted");
  assert.equal(await page.getByRole("switch", { name: "Unticked" }).count(), 0);

  await page.goto(BASE + "/planner?view=day");
  await page.getByText("Pick up the twins").waitFor();
  await page.getByText("Team meeting").waitFor();
  await page.goto(BASE + "/planner?view=week");
  await page.getByText("Team meeting").first().waitFor({ state: "attached" });

  await page.goto(BASE + "/settings?tab=calendar");
  await page.getByRole("switch", { name: "Work" }).click();
  for (let i = 0; i < 40 && !(await links(user))[0].hiddenCalendars.length; i++) await new Promise(r => setTimeout(r, 100));
  await page.goto(BASE + "/planner?view=day");
  await page.getByText("Pick up the twins").waitFor();
  assert.equal(await page.getByText("Team meeting").count(), 0);

  await page.goto(BASE + "/settings?tab=calendar");
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByText("Disconnected.").waitFor();
  assert.deepEqual([(await links(user)).length, revoked], [0, ["lasting-key"]]);
  // Requests to outside services are counted for the admin. The pretend Google isn't one we know by name.
  const counted = () => db.usageCount.findFirst({ where: { kind: "service", name: "Other", calls: { gt: 5 } } });
  await until("counts requests to outside services", counted);
  assert.equal((await counted()).failed, 0);
});

test("saying no, or leaving a box unticked, connects nothing", { timeout: 90000 }, async () => {
  const { page, user } = await signedIn();
  grant = "";
  await connect(page, "Nothing was connected.");
  grant = READ.split(" ")[0];
  await connect(page, "needs both boxes ticked");
  assert.equal((await links(user)).length, 0);
});

test("someone else's answer from Google is refused", { timeout: 60000 }, async () => {
  const { page, user } = await signedIn();
  await page.goto(BASE + "/api/google-calendar/callback?code=stolen&state=guess");
  await page.waitForURL(/\/settings/);
  assert.equal((await links(user)).length, 0);
});

test("when Google ends the connection the app says so, and deleting the account cancels access", { timeout: 90000 }, async () => {
  const { page, user } = await signedIn();
  await connect(page, "Connected.");
  ended = true;
  await page.goto(BASE + "/settings?tab=calendar");
  await page.getByText("Google ended the connection").waitFor();
  assert.equal((await links(user)).length, 0);
  ended = false;
  await connect(page, "Connected.");
  await page.goto(BASE + "/settings?tab=account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await page.waitForURL(/\/auth\/sign-in/, { timeout: 15000 });
  assert.deepEqual([(await links(user)).length, revoked], [0, ["lasting-key"]]);
});

test("plans are copied to a separate calendar, follow changes, and go away when turned off", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn();
  const goal = await db.goal.create({ data: { userId: user.id, clientId: "chavrusa", title: "Learn with Dovid", cadence: "one-time", measure: "binary" } });
  const iso = new Intl.DateTimeFormat("en-CA").format(new Date());
  const day = (offset) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + offset); return d; };
  const add = (clientId, offset, scheduledTime) => db.assignment.create({ data: { userId: user.id, goalId: goal.id, clientId, date: day(offset), scheduledTime, durationMins: 45, location: "Main shul" } });
  const soon = await add("soon", 1, "14:00");
  await add("untimed", 2, null); await add("far", 40, "09:00");
  await connect(page, "Connected.");
  assert.equal(ours, null, "nothing is copied until they turn it on");

  // A box left unticked changes nothing, and the connection they had still works.
  await page.getByRole("switch", { name: "Copy my plans to Google" }).click();
  await page.getByText("Google didn’t get your permission").waitFor({ timeout: 15000 });
  assert.deepEqual([asked.scope, ours, revoked, (await links(user)).length], [PLANS, null, [], 1]);

  grant = PLANS;
  await page.getByRole("switch", { name: "Copy my plans to Google" }).click();
  await page.getByText("Your plans are being added").waitFor({ timeout: 15000 });
  await until("the plan reaches Google", () => live().length === 1);
  const [event] = live();
  assert.deepEqual([event.summary, event.location, event.start.dateTime, event.end.dateTime.slice(11)],
    ["Learn with Dovid", "Main shul", day(1).toISOString().slice(0, 10) + "T14:00:00", "14:45:00"]);
  assert.equal(await page.getByRole("switch", { name: "Beseder", exact: true }).count(), 0, "our own copy isn't offered back to us");

  // A change made in the app itself: sent the way the planner sends it.
  const send = (assignments) => page.evaluate(async (body) => (await fetch("/api/assignments", { method: "PUT", headers: { "Content-Type": "application/json" }, body })).status, JSON.stringify(assignments));
  const item = { id: "soon", goalId: "chavrusa", date: day(1).toISOString().slice(0, 10), scheduledTime: "16:30", durationMins: 45 };
  assert.equal(await send([item]), 200);
  await until("the new time reaches Google", () => live()[0]?.start.dateTime.endsWith("16:30:00"));
  assert.equal(await send([]), 200);
  await until("a removed plan leaves Google", () => live().length === 0);
  assert.equal(await send([item]), 200);
  await until("a plan that comes back is shown again", () => live().length === 1);
  assert.equal(live()[0].id, soon.id.replaceAll("-", ""));

  // Ticked off with a finish time and no plan: on the day's timeline, so in Google too. Without a time it's on neither.
  const today = { goalId: "chavrusa", date: iso, completed: true, loggedDate: iso };
  assert.equal(await send([item, { ...today, id: "finished", completedAt: "08:05", durationMins: 15 }]), 200);
  await until("a finished goal reaches Google", () => live().length === 2);
  const finished = live().find(e => e.summary.startsWith("✓"));
  assert.deepEqual([finished.summary, finished.start.dateTime, finished.end.dateTime], ["✓ Learn with Dovid", iso + "T07:50:00", iso + "T08:05:00"]);
  assert.equal(await send([item, { ...today, id: "finished" }]), 200);
  await until("without a time it leaves Google", () => live().length === 1);

  await page.getByRole("switch", { name: "Copy my plans to Google" }).click();
  await page.getByText("removed from Google").waitFor();
  assert.deepEqual([ours, (await db.assignment.count({ where: { userId: user.id, deletedAt: null } })) > 0], [null, true]);

  // Allowed already, so turning it on again doesn't go through Google. Disconnecting cleans up.
  asked = null;
  await page.getByRole("switch", { name: "Copy my plans to Google" }).click();
  await until("the calendar is made again", () => live().length === 1);
  assert.equal(asked, null);
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByText("Disconnected.").waitFor();
  assert.deepEqual([ours, (await links(user)).length], [null, 0]);
});
