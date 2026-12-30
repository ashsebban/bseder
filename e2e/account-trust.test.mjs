// Browser test: deleting an account deletes everything in it, and a browser can't change its own standing.
// Setup steps are at the top of auth.test.mjs.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { chromium } from "playwright";
import { BASE, startApp, serverActionId } from "./harness.mjs";
import { TODOS } from "../src/features/admin/content/todos.ts";
import { REVIEW_AREAS } from "../src/features/admin/content/review-areas.ts";

const PASSWORD = "first-password-123";
let app, db, browser;
before(async () => { app = await startApp(); db = app.db; browser = await chromium.launch(); });
after(async () => { await browser?.close(); await app?.stop(); });
beforeEach(async () => {
  await db.authRateBucket.deleteMany({});
  await db.adminEvent.deleteMany({});
  await db.user.deleteMany({});
});
const makeUser = async (email, data = {}) => db.user.create({ data: { email, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true, ...data } });
async function fill(user) {
  await db.userPreferences.create({ data: { userId: user.id, gender: "female" } });
  await db.shabbosPlan.create({ data: { userId: user.id, endsOn: "2026-12-26", data: { meals: [], shopping: [] } } });
  await db.person.create({ data: { userId: user.id, personId: "p", data: { id: "p", name: "Private person" } } });
  await db.family.create({ data: { userId: user.id, familyId: "f", name: "Private family", size: 2 } });
  const goal = await db.goal.create({ data: { userId: user.id, clientId: "g", title: "Private goal", cadence: "daily", measure: "binary", source: "custom" } });
  await db.goal.create({ data: { userId: user.id, clientId: "old", title: "Removed goal", cadence: "daily", measure: "binary", source: "custom", deletedAt: new Date() } });
  await db.goalMilestone.create({ data: { goalId: goal.id, label: "Private step" } });
  await db.assignment.create({ data: { userId: user.id, goalId: goal.id, clientId: "a", date: new Date("2026-12-01T00:00:00Z"), completed: true, status: "completed" } });
  await db.userGoalOrder.create({ data: { userId: user.id, goalId: goal.id, sortOrder: 1 } });
  await db.adminEvent.create({ data: { type: "signup", userEmail: user.email } });
}
const left = async (user) => {
  const where = { userId: user.id };
  return Promise.all([
    db.user.count({ where: { id: user.id } }), db.userPreferences.count({ where }), db.shabbosPlan.count({ where }), db.goal.count({ where }),
    db.goalMilestone.count({ where: { goal: where } }), db.assignment.count({ where }), db.userGoalOrder.count({ where }), db.adminEvent.count({ where: { OR: [where, { userEmail: user.email }] } }), db.person.count({ where }), db.family.count({ where }),
  ]);
};
async function signIn(email, to = /\/planner/) {
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(to, { timeout: 15000 });
  return page;
}

test("deleting an account leaves nothing of it, and nobody else's is touched", { timeout: 90000 }, async () => {
  const sam = await makeUser("sam@example.test"), other = await makeUser("other@example.test");
  await fill(sam); await fill(other);
  const page = await signIn(sam.email);
  await page.goto(BASE + "/settings?tab=account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await page.waitForURL(/\/auth\/sign-in/, { timeout: 15000 });
  assert.deepEqual(await left(sam), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(await left(other), [1, 1, 1, 2, 1, 1, 1, 1, 1, 1]);
});

test("a browser can't mark itself finished with onboarding or make itself an admin", { timeout: 60000 }, async () => {
  await makeUser("new@example.test", { onboardingComplete: false });
  const page = await signIn("new@example.test", /\/onboarding/);
  const session = await page.evaluate(async () => {
    const { csrfToken } = await (await fetch("/api/auth/csrf")).json();
    const data = { onboardingComplete: true, isAdmin: true, user: { onboardingComplete: true, isAdmin: true } };
    return (await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csrfToken, data }) })).json();
  });
  assert.equal(session.user.onboardingComplete, false);
  assert.equal(session.user.isAdmin, false);
  await page.goto(BASE + "/planner");
  assert.match(page.url(), /\/onboarding/);
});

test("losing admin rights takes effect without signing in again, and use is recorded", { timeout: 60000 }, async () => {
  const user = await makeUser("admin@example.test", { isAdmin: true });
  const page = await signIn(user.email);
  assert.equal((await page.goto(BASE + "/admin")).status(), 200);
  await page.getByRole("button", { name: /^Accounts/ }).click();
  await page.getByText(/^Here today/).waitFor();
  assert.ok((await db.user.findUnique({ where: { id: user.id } })).lastActiveAt);
  await db.user.update({ where: { id: user.id }, data: { isAdmin: false } });
  assert.equal((await page.goto(BASE + "/admin")).status(), 404);
  assert.equal(await page.evaluate(async () => (await fetch("/api/auth/session")).json().then(s => s.user.isAdmin)), false);
});

test("every page sends the security headers", { timeout: 60000 }, async () => {
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  const headers = (await page.goto(BASE + "/auth/sign-in")).headers();
  assert.match(headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.match(headers["strict-transport-security"], /max-age=31536000/);
  assert.match(headers["permissions-policy"], /geolocation=\(self\)/);
  assert.equal(headers["x-powered-by"], undefined);
});

test("anyone can read the about and privacy pages without signing in", { timeout: 60000 }, async () => {
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  for (const [path, says] of [["/about", "A planner built around the Jewish week"], ["/privacy", "Limited Use requirements"]]) {
    assert.equal((await page.goto(BASE + path)).status(), 200);
    assert.equal(new URL(page.url()).pathname, path);
    await page.getByText(says).waitFor();
  }
  await page.goto(BASE + "/auth/sign-in");
  await page.getByRole("link", { name: "Privacy" }).click();
  await page.waitForURL(/\/privacy$/);
});

test("an admin's checklist saves, and nobody else can open it", { timeout: 90000 }, async () => {
  await db.adminChecklistItem.deleteMany({});
  await makeUser("admin@example.test", { isAdmin: true });
  await makeUser("other@example.test");
  const page = await signIn("admin@example.test");
  await page.goto(BASE + "/settings");
  await page.getByRole("link", { name: "Admin", exact: true }).click();
  await page.waitForURL(/\/admin$/);
  await page.getByRole("button", { name: /^To do/ }).click();
  await page.waitForURL(/\/admin\?tab=todo$/);
  await page.getByLabel("Add a to-do").fill("Call Rafi");
  await page.keyboard.press("Enter");
  await page.getByText("Call Rafi").waitFor();
  await page.getByText(TODOS[0].title).click();
  const done = () => db.adminChecklistItem.count({ where: { id: TODOS[0].id, doneAt: { not: null } } });
  for (let i = 0; i < 40 && !(await done()); i++) await new Promise((r) => setTimeout(r, 100));
  await page.reload();
  await page.getByText("Call Rafi").waitFor();
  await page.getByRole("button", { name: "Done (1)" }).click();
  assert.equal(await page.getByRole("checkbox", { name: TODOS[0].title }).isChecked(), true);
  // The browser's own back button goes to the overview, not out of Admin.
  await page.goto(BASE + "/admin");
  await page.getByRole("button", { name: /^To do/ }).click();
  await page.getByText("Call Rafi").waitFor();
  await page.goBack();
  await page.waitForURL(/\/admin$/);
  await page.getByRole("region", { name: "Today" }).waitFor();

  const other = await signIn("other@example.test");
  assert.equal((await other.goto(BASE + "/admin")).status(), 404);
  await other.goto(BASE + "/settings");
  assert.equal(await other.getByRole("link", { name: "Admin", exact: true }).count(), 0);
  // Straight to the server, skipping the page. The admin's own call shows that this way in works.
  const send = (who, path, title) => who.request.post(BASE + path, { headers: { "Next-Action": serverActionId("addTodo"), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" }, data: JSON.stringify([title]) });
  await send(page, "/admin", "from the admin");
  for (const path of ["/admin", "/settings", "/planner"]) await send(other, path, "sneaky");
  assert.equal(await db.adminChecklistItem.count({ where: { title: "from the admin" } }), 1);
  assert.equal(await db.adminChecklistItem.count({ where: { title: "sneaky" } }), 0);
});

test("an admin saves a pasted code review and deletes it, and nobody else can add one", { timeout: 90000 }, async () => {
  await db.codeReview.deleteMany({ where: { reviewer: { not: "Outside AI review" } } });
  await makeUser("admin@example.test", { isAdmin: true });
  await makeUser("other@example.test");
  const page = await signIn("admin@example.test");
  await page.goto(BASE + "/admin?tab=reviews");
  await page.getByRole("button", { name: /Outside AI review.*6\.8/ }).waitFor(); // the first one came with the migration
  const box = page.getByLabel(/Paste its answer here/);
  await box.fill("I can’t open that repository.");
  await page.getByText("The scores aren’t in there.").waitFor();
  const scores = Object.fromEntries(REVIEW_AREAS.map((a) => [a.id, { score: 7.5, why: "Because.", evidence: ["src/lib/auth.ts:42"] }]));
  const answer = "My review.\n```json\n" + JSON.stringify({ besederReview: 1, reviewer: "Some AI", commit: "5f5e318", filesRead: 40, couldNotCheck: "", summary: "Good so far.", scores, problems: [{ title: "Fix this", severity: "high", fix: "", evidence: [] }] }) + "\n```";
  await box.fill(answer);
  await page.getByLabel("Which AI was it?").fill("Some AI 5");
  await page.getByRole("button", { name: "Save this review" }).click();
  await page.getByRole("button", { name: /Some AI 5.*7\.5/ }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: /Some AI 5.*7\.5/ }).waitFor();
  await page.getByText("Fix this").waitFor();

  const other = await signIn("other@example.test");
  const send = (who, action, args) => who.request.post(BASE + "/settings", { headers: { "Next-Action": serverActionId(action), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" }, data: JSON.stringify(args) });
  await send(other, "saveReview", [answer, "sneaky"]);
  assert.equal(await db.codeReview.count({ where: { reviewer: "sneaky" } }), 0);
  const { id } = await db.codeReview.findFirst({ where: { reviewer: "Some AI 5" } });
  await send(other, "deleteReview", [id]);
  assert.equal(await db.codeReview.count({ where: { id } }), 1);

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await page.getByRole("button", { name: /Some AI 5/ }).waitFor({ state: "detached" });
  assert.equal(await db.codeReview.count({ where: { id } }), 0);
  assert.equal(await db.adminEvent.count({ where: { type: "admin-action", details: { contains: "Some AI 5" } } }), 1);
});

test("a message from the contact page reaches the admin, who can delete it; too many are refused", { timeout: 90000 }, async () => {
  await db.contactMessage.deleteMany({});
  await makeUser("admin@example.test", { isAdmin: true });
  const visitor = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  const send = async (text) => {
    await visitor.goto(BASE + "/contact");
    await visitor.getByLabel("Your email").fill("visitor@example.test");
    await visitor.getByLabel("Message").fill(text);
    await visitor.getByRole("button", { name: "Send message" }).click();
  };
  for (const text of ["<b>Shul times</b> are off", "two", "three"]) { await send(text); await visitor.getByText("Thanks, we got your message.").waitFor(); }
  await send("four");
  await visitor.getByText("Please try again in an hour").waitFor();
  assert.equal(await db.contactMessage.count(), 3);

  const page = await signIn("admin@example.test");
  await page.goto(BASE + "/admin");
  await page.getByRole("button", { name: "Messages 3 waiting" }).click();
  const item = page.getByRole("listitem").filter({ hasText: "<b>Shul times</b> are off" });
  await item.getByRole("button", { name: "Delete" }).click();
  await item.getByRole("button", { name: "Yes, delete" }).click();
  await page.getByRole("button", { name: "Messages 2 waiting" }).waitFor();
  assert.equal(await db.contactMessage.count(), 2);
});

test("a daily quote shows only after an admin approves it, and only admins can", { timeout: 90000 }, async () => {
  await db.quoteTag.deleteMany({});
  await makeUser("admin@example.test", { isAdmin: true });
  const page = await signIn("admin@example.test");
  // Sunday, so it isn't a Friday quote.
  const today = () => page.evaluate(async () => (await (await fetch("/api/daily-quote?date=2026-12-27", { cache: "no-store" })).json()).quote);
  assert.equal(await today(), null);
  await page.goto(BASE + "/admin");
  await page.getByRole("button", { name: /^Quotes/ }).click();
  const item = page.getByRole("listitem").filter({ hasText: "Buy yourself a friend" });
  await item.getByRole("button", { name: "Rabbi confirmed" }).click();
  await item.getByLabel("Which rabbi?").fill("Rav Cohen");
  await item.getByRole("button", { name: "Confirm", exact: true }).click();
  await page.getByRole("button", { name: "Confirmed (1)" }).click();
  await page.getByText("Confirmed by Rav Cohen").waitFor();
  for (let i = 0; i < 40 && !(await db.quoteTag.count()); i++) await new Promise(r => setTimeout(r, 100));
  assert.equal((await today()).id, "avos-buy-a-friend");
  await page.goto(BASE + "/planner?view=day&date=2026-12-27");
  // The phone and computer layouts each have the card; only one shows.
  await page.getByText("Buy yourself a friend").filter({ visible: true }).waitFor();

  // Straight to the server, skipping the page. The admin's own call shows that this way in works.
  const [{ wording }] = await db.quoteTag.findMany();
  const send = (who, path, status) => who.request.post(BASE + path, { headers: { "Next-Action": serverActionId("tagQuote"), "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" }, data: JSON.stringify(["avos-buy-a-friend", status, wording]) });
  await makeUser("other@example.test");
  const other = await signIn("other@example.test");
  for (const path of ["/admin", "/settings", "/planner"]) await send(other, path, "hidden");
  assert.equal((await db.quoteTag.findMany())[0].status, "confirmed");
  await send(page, "/admin", "hidden");
  assert.equal((await db.quoteTag.findMany())[0].status, "hidden");
});
