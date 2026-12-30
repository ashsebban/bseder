// Browser test: who sees which mikvahs.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { createServer } from "node:http";
import { chromium } from "playwright";
import { BASE, startApp } from "./harness.mjs";

const PASSWORD = "first-password-123";
let app, db, browser, directory, working = true;
const asked = [];
before(async () => {
  // Stands in for mikvah.org, whose real addresses are private.
  directory = createServer((req, res) => {
    asked.push(req.url);
    if (!working) { res.writeHead(500); return res.end(); }
    res.setHeader("Content-Type", "application/json");
    const row = { id: "7", name: "Test Mikvah of Teaneck", shul: "", type: null, address: "1 Main Street", city: "Teaneck", state: "NJ", country: "United States", latitude: "40.90", longitude: "-74.00" };
    res.end(JSON.stringify(req.url.startsWith("/near") ? { success: true, result: [row] } : { ...row, success: true, phone1: "201-555-0100", schedule: "Nightly by appointment" }));
  });
  await new Promise(resolve => directory.listen(3199, "127.0.0.1", resolve));
  process.env.MIKVAH_SEARCH_URL = "http://127.0.0.1:3199/near?a={lat}&b={lng}";
  process.env.MIKVAH_DIRECTORY_OPEN = "yes";
  process.env.MIKVAH_DETAILS_URL = "http://127.0.0.1:3199/one?id={id}";
  app = await startApp(); db = app.db; browser = await chromium.launch();
});
after(async () => { await browser?.close(); await app?.stop(); directory?.close(); });
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.assignment.deleteMany({});
  await db.goal.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.user.deleteMany({});
});
async function signedIn({ isAdmin = false, gender }) {
  const email = "sam@example.test";
  const user = await db.user.create({ data: { email, displayName: "Sam", isAdmin, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}

async function openFromMenu(page) {
  const bar = page.getByRole("navigation", { name: "Mobile navigation" });
  await page.waitForLoadState("networkidle"); // the bar settles once it knows who this is
  if (!(await bar.getByRole("link", { name: "Mikvahs" }).count())) await page.getByRole("button", { name: "User menu" }).click();
  await page.getByRole("link", { name: "Mikvahs" }).last().click();
  await page.waitForURL(/\/mikvahs/);
}

test("a woman finds mikvahs near a place, with details and credit to mikvah.org", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "female" });
  await openFromMenu(page);
  await page.getByRole("button", { name: "Test Mikvah of Teaneck" }).click();
  await page.getByRole("link", { name: "201-555-0100" }).waitFor();
  assert.ok(await page.getByText("Powered by mikvah.org").isVisible());
  assert.equal(await page.getByRole("button", { name: "Men", exact: true }).count(), 0);
  assert.match(asked[0], /^\/near\?a=-?\d+(\.\d{1,2})?&b=-?\d+(\.\d{1,2})?$/, "only a rounded place is sent");
});
test("nothing about the page is counted, not even a total", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "female" });
  const before = asked.length;
  await db.usageCount.deleteMany({});
  assert.equal((await page.request.post(BASE + "/api/mikvahs", { data: { lat: 30 + Math.random(), lng: -90 } })).status(), 200);
  assert.equal(asked.length, before + 1, "mikvah.org was really asked");
  await page.request.get(BASE + "/api/daily-quote?date=2026-12-27");
  const rows = () => db.usageCount.findMany();
  for (let i = 0; i < 120 && !(await rows()).some(r => r.name === "api/daily-quote GET"); i++) await new Promise(r => setTimeout(r, 250));
  assert.ok((await rows()).some(r => r.name === "api/daily-quote GET"), "other things are");
  assert.deepEqual((await rows()).filter(r => /mikvah/i.test(r.name) || r.kind === "service"), []);
});
test("she adds an appointment, with the drive, and it doesn't say what it is", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "female" });
  await openFromMenu(page);
  await page.getByRole("button", { name: "Test Mikvah of Teaneck" }).click();
  await page.getByRole("button", { name: "Add my appointment" }).click();
  await page.getByLabel("Day", { exact: true }).fill("2030-01-02");
  await page.getByLabel("Time", { exact: true }).fill("20:30");
  assert.match(await page.getByRole("link", { name: "Check in Google Maps" }).getAttribute("href"), /destination=1\+Main\+Street/);
  for (let i = 0; i < 60 && !(await page.getByText("240 min", { exact: true }).count()); i++) await page.getByRole("button", { name: "Longer drive" }).click();
  for (let i = 0; i < 42; i++) await page.getByRole("button", { name: "Shorter drive" }).click();
  await page.getByText("Leave by 8pm", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Add to calendar" }).click();
  await page.getByRole("status").filter({ hasText: "Added to your calendar" }).waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0, "the sheet closes");
  let saved = [];
  for (let i = 0; i < 40 && saved.length < 2; i++) { await page.waitForTimeout(250); saved = await db.assignment.findMany({ include: { goal: true } }); }
  const at = title => saved.find(row => row.goal.title.startsWith(title));
  assert.equal(at("Appointment")?.scheduledTime, "20:30");
  assert.deepEqual([at("Drive")?.scheduledTime, at("Drive")?.durationMins], ["20:00", 30]);
  assert.doesNotMatch(JSON.stringify(saved), /mikvah|main street/i);
  await page.getByRole("link", { name: "See it" }).click();
  await page.waitForURL(/view=day&date=2030-01-02/);
  await page.getByText("Appointment", { exact: true }).first().waitFor();
});
test("when mikvah.org is down, she sees our own list", { timeout: 60000 }, async () => {
  working = false;
  try {
    const page = await signedIn({ gender: "female" });
    // A place no other test asked about, since answers are saved for a day.
    await page.route("**/api/mikvahs", route => route.continue({ postData: JSON.stringify({ lat: 10, lng: 10 }) }));
    await openFromMenu(page);
    await page.getByRole("heading", { name: "The West Side Mikvah", exact: true }).waitFor();
    assert.equal(await page.getByText("The Rennert Mikvah").count(), 0);
  } finally { working = true; }
});
test("a man sees men's and keilim mikvahs", { timeout: 60000 }, async () => {
  const page = await signedIn({ gender: "male" });
  await openFromMenu(page);
  await page.getByRole("heading", { name: "The West Side Mikvah (men)" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Women", exact: true }).count(), 0);
  assert.equal(await page.getByText("Dombrov Mikvah").count(), 0);
});
test("an admin also sees the ones held back", { timeout: 60000 }, async () => {
  const page = await signedIn({ isAdmin: true, gender: "male" });
  await openFromMenu(page);
  await page.getByRole("button", { name: "Men", exact: true }).click();
  await page.getByRole("heading", { name: "Dombrov Mikvah" }).waitFor();
});
