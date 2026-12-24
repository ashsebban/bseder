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
let app, db, browser, google;
let grant, ended, revoked, asked; // how the pretend Google behaves, and what it saw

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
    if (url.pathname.endsWith("/calendarList")) return json({ items: [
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
  grant = READ; ended = false; revoked = []; asked = null;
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
