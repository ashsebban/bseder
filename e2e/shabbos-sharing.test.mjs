// Browser test: a couple shares one Shabbos plan, both changes are kept, and it can be ended.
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
async function person(name, gender = "female") {
  const user = await db.user.create({ data: { email: name.toLowerCase() + "@example.test", displayName: name, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender, locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  return { user, page };
}
async function signIn(page, name) {
  await page.fill('input[type="email"]', name.toLowerCase() + "@example.test");
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
}
const api = (page, body) => page.evaluate(async (body) => { const r = await fetch("/api/shabbos-share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; }, body);
async function add(page, text) {
  await page.getByLabel("Add to the shopping list").fill(text);
  await page.keyboard.press("Enter");
}
async function until(check, what) {
  for (let i = 0; i < 60; i += 1) { if (await check()) return; await new Promise(r => setTimeout(r, 250)); }
  assert.fail(what);
}
const list = async (userId) => ((await db.shabbosPlan.findFirst({ where: { userId, endsOn: "shopping" } }))?.data.shopping ?? []).map(i => i.text).sort();

test("a wife invites her husband, both change the list, and he leaves with a copy", { timeout: 180000 }, async () => {
  const wife = await person("Rivky"), husband = await person("Dovid", "male"), stranger = await person("Someone");
  await wife.page.goto(BASE + "/auth/sign-in");
  await signIn(wife.page, "Rivky");
  await wife.page.waitForURL(/\/planner/);
  await wife.page.goto(BASE + "/shopping");
  await add(wife.page, "Wine");
  await wife.page.getByRole("button", { name: "Share with your family" }).click();
  await wife.page.getByRole("button", { name: "Make an invite link" }).click();
  const link = await wife.page.getByText(/\/join#/).innerText();
  await wife.page.getByRole("button", { name: "Close" }).click();
  assert.equal(await db.shabbosInvite.count({ where: { tokenHash: link.split("#")[1] } }), 0, "the link itself isn't stored");

  // He isn't signed in when he opens it, and is brought back to it afterwards.
  await husband.page.goto(link);
  await husband.page.waitForFunction(() => !location.hash, null, { timeout: 15000 }); // the invite leaves the address bar
  await husband.page.getByRole("link", { name: "I have one, sign in" }).click();
  await signIn(husband.page, "Dovid");
  await husband.page.getByRole("heading", { name: "Plan Shabbos with Rivky" }).waitFor();
  await husband.page.getByRole("button", { name: "Join" }).click();
  await husband.page.waitForURL(/\/shopping$/);
  await husband.page.getByRole("button", { name: "Shared with Rivky" }).waitFor();
  await husband.page.getByText("Wine", { exact: true }).waitFor();

  // Both at once. Neither page has seen the other's item when it saves.
  await Promise.all([add(husband.page, "Herring"), add(wife.page, "Flowers")]);
  await until(async () => (await list(wife.user.id)).join() === "Flowers,Herring,Wine", "both changes are saved");
  for (const { page } of [wife, husband]) for (const text of ["Herring", "Flowers"]) await page.getByText(text, { exact: true }).waitFor({ timeout: 25000 });

  // She sees that he is there and what he is typing in, and that he left.
  await husband.page.getByLabel("Add to the shopping list").focus();
  await wife.page.getByText("Dovid is editing the shopping list").waitFor({ timeout: 25000 });
  await husband.page.getByLabel("Add to the shopping list").blur();
  await wife.page.getByText("Dovid is editing the shopping list").waitFor({ state: "detached", timeout: 25000 });
  await wife.page.getByRole("button", { name: "Shared with Dovid" }).getByText("Here now").waitFor({ state: "attached" });

  await stranger.page.goto(link);
  await stranger.page.getByRole("link", { name: "I have one, sign in" }).click();
  await signIn(stranger.page, "Someone");
  await stranger.page.getByText(/already used/).waitFor();
  assert.equal((await api(stranger.page, { action: "end", memberId: husband.user.id })).status, 404, "a stranger can't end it");
  assert.equal(await db.shabbosShare.count(), 1);
  assert.equal((await api(husband.page, { action: "invite" })).status, 403, "only the person who started it invites");

  await husband.page.getByRole("button", { name: "Shared with Rivky" }).click();
  await husband.page.getByRole("button", { name: "Stop sharing" }).click();
  await husband.page.getByRole("button", { name: "Yes, stop sharing" }).click();
  await husband.page.getByRole("button", { name: "Make an invite link" }).waitFor();
  await husband.page.getByRole("button", { name: "Close" }).click();
  await add(husband.page, "Private");
  await until(async () => (await list(husband.user.id)).includes("Private"), "his own list again");
  assert.deepEqual(await list(husband.user.id), ["Flowers", "Herring", "Private", "Wine"], "he kept a copy");
  assert.deepEqual(await list(wife.user.id), ["Flowers", "Herring", "Wine"], "she doesn't see what he adds now");
});

test("two people inviting each other end up on one list, and an old page can't write to the wrong one", { timeout: 120000 }, async () => {
  const a = await person("Rivky"), b = await person("Dovid", "male");
  for (const [who, name] of [[a, "Rivky"], [b, "Dovid"]]) { await who.page.goto(BASE + "/auth/sign-in"); await signIn(who.page, name); await who.page.waitForURL(/\/planner/); }
  const [toA, toB] = await Promise.all([api(b.page, { action: "invite" }), api(a.page, { action: "invite" })]);
  const results = await Promise.all([api(a.page, { action: "join", token: toA.body.token }), api(b.page, { action: "join", token: toB.body.token })]);
  assert.deepEqual(results.map(r => r.status).filter(s => s === 200).length, 1, "only one of the two goes through");
  assert.equal(await db.shabbosShare.count(), 1);
  const { memberId } = await db.shabbosShare.findFirst();
  const member = memberId === a.user.id ? a : b;
  const put = (page) => page.evaluate(async () => (await fetch("/api/shabbos-plan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: "2026-12-26", revision: 0, plan: { meals: [], shopping: [] } }) })).status);
  assert.equal(await put(member.page), 409, "a page from before joining is refused");
});
