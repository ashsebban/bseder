// Browser test: the Usage tab in Admin counts calls, people and sizes, and never says who.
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
  await db.adminEvent.deleteMany({});
  await db.user.deleteMany({});
  await db.usageCount.deleteMany({});
});
const makeUser = async (email, data = {}) => db.user.create({ data: { email, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true, ...data } });
async function signIn(email) {
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return page;
}
async function until(what, check) { for (let i = 0; i < 120; i++) { const found = await check(); if (found) return found; await new Promise(r => setTimeout(r, 250)); } assert.fail(what); }

test("an admin sees calls, people and sizes; each person counts once a day", { timeout: 90000 }, async () => {
  await makeUser("admin@example.test", { isAdmin: true });
  const other = await makeUser("other@example.test", { lastActiveAt: new Date(Date.now() - 3 * 86400_000) });
  const visitor = await signIn("other@example.test");
  // Many at once, on a day they haven't been here yet.
  await Promise.all(Array.from({ length: 8 }, () => visitor.request.get(BASE + "/api/daily-quote?date=2026-12-27")));
  const page = await signIn("admin@example.test");
  await page.goto(BASE + "/admin");
  await page.getByText("Everything looks fine today").waitFor();
  await page.getByRole("button", { name: /^Usage/ }).click();
  const part = name => page.getByRole("region", { name });
  await page.getByText("Counting started today").waitFor();
  if (!(await part("App calls").getByText("Daily quote").count())) await part("App calls").getByRole("button", { name: /^Show all/ }).click();
  await part("App calls").getByText("Daily quote").waitFor();
  await page.getByRole("button", { name: "Services", exact: true }).click();
  // No keys in this test, so nothing may look as if it's working.
  await part("Outside services").getByText("Nobody can reset a forgotten password.").waitFor();
  assert.equal(await part("Outside services").getByText(/of (2,000|10,000|100) free/).count(), 1); // the weather, which needs no key
  await page.getByRole("button", { name: "Storage", exact: true }).click();
  const people = part("Database").getByRole("listitem").filter({ hasText: /^People/ });
  if (!(await people.count())) await part("Database").getByRole("button", { name: /^Show all/ }).click();
  await people.getByText("2 rows").waitFor();

  const rows = await db.usageCount.findMany();
  const quote = rows.find(r => r.name === "api/daily-quote GET");
  assert.ok(quote.calls >= 8 && quote.bytes > 0n && quote.failed === 0, JSON.stringify([quote.calls, String(quote.bytes), quote.failed]));
  assert.equal(rows.find(r => r.kind === "people").calls, 2);
  assert.ok(rows.find(r => r.kind === "size").bytes > 100_000n);
  // Nothing in the table points to a person.
  const saved = JSON.stringify(rows, (_, v) => typeof v === "bigint" ? Number(v) : v);
  assert.equal(saved.includes(other.id) || saved.includes("example.test"), false);

  assert.equal((await visitor.goto(BASE + "/admin")).status(), 404);
});

test("tapping around works at once while the numbers refresh", { timeout: 60000 }, async () => {
  await makeUser("admin@example.test", { isAdmin: true });
  const page = await signIn("admin@example.test");
  await page.goto(BASE + "/admin");
  await page.waitForLoadState("networkidle");
  let slowed = 0;
  await page.route("**/admin**", async route => { if (route.request().headers().rsc) { slowed += 1; await new Promise(r => setTimeout(r, 4000)); } await route.continue().catch(() => {}); });
  const soon = { timeout: 1500 }, region = name => page.getByRole("region", { name });
  await page.getByRole("button", { name: "Refresh" }).click();
  await page.getByRole("button", { name: /^Usage/ }).click();
  await region("App calls").waitFor(soon);
  await page.getByRole("button", { name: "Services", exact: true }).click();
  await region("Outside services").waitFor(soon);
  await page.goBack();
  await region("Today").waitFor(soon);
  await page.getByRole("button", { name: /^Accounts/ }).click();
  await page.getByText(/^Here today/).waitFor(soon);
  await page.waitForTimeout(6000); // the refresh lands, and nothing moves
  assert.ok(slowed > 0);
  assert.ok(await page.getByText(/^Here today/).isVisible());
  assert.match(page.url(), /\/admin\?tab=people$/);
});

test("counts from separate saves add up", { timeout: 90000 }, async () => {
  await makeUser("sam@example.test");
  const page = await signIn("sam@example.test");
  const ask = () => page.request.get(BASE + "/api/daily-quote?date=2026-12-27");
  const calls = async () => (await db.usageCount.findFirst({ where: { name: "api/daily-quote GET" } }))?.calls ?? 0;
  await page.goto("about:blank"); // so the page's own requests don't count
  await until("the first ones are saved", async () => { await ask(); return (await calls()) > 0; });
  const first = await until("saving settles", async () => { const n = await calls(); await new Promise(r => setTimeout(r, 12_000)); return n === await calls() && n; });
  await ask(); await ask();
  await until("two more are added", async () => (await calls()) === first + 2);
});

test("a crash is in the admin log, by place and kind only", { timeout: 90000 }, async () => {
  await makeUser("sam@example.test");
  const page = await signIn("sam@example.test");
  // Hide a table for a moment, so that the server fails.
  await db.$executeRawUnsafe("RENAME TABLE quote_tags TO quote_tags_away");
  try { assert.equal((await page.request.get(BASE + "/api/daily-quote?date=2026-12-27")).status(), 500); }
  finally { await db.$executeRawUnsafe("RENAME TABLE quote_tags_away TO quote_tags"); }
  const [event] = await until("logged", async () => { const found = await db.adminEvent.findMany({ where: { type: "error" } }); return found.length && found; });
  assert.equal(event.details, "api/daily-quote GET: PrismaClientKnownRequestError P2021");
  assert.deepEqual([event.userId, event.userEmail], [null, null]);
  const row = await until("counted as failed", () => db.usageCount.findFirst({ where: { name: "api/daily-quote GET", failed: { gt: 0 } } }));
  assert.equal(row.failed, 1);
});
