// Browser tests for sign-in protections, run against the real app and a throwaway MySQL database.
//
//   1. Build once:             npm run build
//   2. Point at a test DB:     export E2E_DATABASE_URL=mysql://user:pass@localhost:3306/bseder_test
//   3. Create its tables:      DATABASE_URL=$E2E_DATABASE_URL npx prisma migrate deploy
//   4. Run:                    npm run test:e2e
//
// Every test starts from an empty database with one account (sam@example.test).
import { describe, test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { chromium, request } from "playwright";
import { BASE, DEFAULT_IP, startApp, serverActionId } from "./harness.mjs";

const EMAIL = "sam@example.test";
const PASSWORD = "first-password-123";
let app, db, browser;

before(async () => {
  app = await startApp();
  db = app.db;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await app?.stop();
});
beforeEach(async () => {
  await db.verificationToken.deleteMany({});
  await db.authRateBucket.deleteMany({});
  await db.userPreferences.deleteMany({});
  await db.account.deleteMany({});
  await db.user.deleteMany({});
  const user = await db.user.create({ data: { email: EMAIL, displayName: "Sam", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id } });
});

// A separate browser, like another phone or laptop, at the given address.
async function device(ip = DEFAULT_IP) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { "x-test-ip": ip } });
  return context.newPage();
}
async function signInWithForm(page, password) {
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
}
// 200 when this browser is signed in, 401 when it isn't.
const loginStatus = async (page) => (await page.request.get(BASE + "/api/goals")).status();

// One sign-in attempt straight to the sign-in endpoint, from the given address. True if it signed in.
async function attempt(ip, email, password) {
  const ctx = await request.newContext({ ignoreHTTPSErrors: true, extraHTTPHeaders: { "x-test-ip": ip } });
  try {
    const { csrfToken } = await (await ctx.get(BASE + "/api/auth/csrf")).json();
    const res = await ctx.post(BASE + "/api/auth/callback/credentials", { form: { csrfToken, email, password, callbackUrl: BASE + "/planner" }, maxRedirects: 0 });
    const location = res.headers()["location"] ?? "";
    return !location.includes("error=") && (await ctx.storageState()).cookies.some((c) => c.name.includes("session-token"));
  } finally {
    await ctx.dispose();
  }
}

describe("password change and reset", () => {
  test("changing the password signs out other devices and keeps this one", { timeout: 90000 }, async () => {
    const laptop = await device(), phone = await device();
    await signInWithForm(laptop, PASSWORD);
    await signInWithForm(phone, PASSWORD);
    assert.equal(await loginStatus(phone), 200);

    await laptop.goto(BASE + "/settings?tab=security");
    await laptop.fill('input[placeholder="Current password"]', PASSWORD);
    await laptop.fill('input[placeholder="New password"]', "second-password-456");
    await laptop.fill('input[placeholder="Confirm new password"]', "second-password-456");
    await laptop.getByRole("button", { name: "Change password" }).click();
    await laptop.getByText("Password updated.").waitFor({ timeout: 15000 });

    assert.match(laptop.url(), /\/settings/, "the device that changed the password stays on Settings");
    assert.equal(await loginStatus(laptop), 200, "the device that changed the password stays signed in");
    assert.equal(await loginStatus(phone), 401, "the other device is signed out");
    await phone.goto(BASE + "/planner");
    assert.match(phone.url(), /\/auth\/sign-in/);

    assert.equal(await attempt("203.0.113.1", EMAIL, PASSWORD), false, "the old password no longer works");
    assert.equal(await attempt("203.0.113.2", EMAIL, "second-password-456"), true, "the new password works");
  });

  test("resetting the password signs out devices that were signed in", { timeout: 90000 }, async () => {
    const phone = await device();
    await signInWithForm(phone, PASSWORD);
    assert.equal(await loginStatus(phone), 200);

    // The link the forgot-password email would contain.
    const token = randomBytes(32).toString("hex");
    await db.verificationToken.create({ data: { identifier: EMAIL, token: createHash("sha256").update(token).digest("hex"), expires: new Date(Date.now() + 3600e3) } });
    const laptop = await device();
    await laptop.goto(`${BASE}/auth/reset-password?token=${token}&email=${encodeURIComponent(EMAIL)}`);
    await laptop.fill('input[placeholder="New password (min. 12 characters)"]', "reset-password-999");
    await laptop.fill('input[placeholder="Confirm new password"]', "reset-password-999");
    await laptop.click('button[type="submit"]');
    for (let i = 0; i < 30 && (await db.verificationToken.count()) > 0; i++) await new Promise((r) => setTimeout(r, 500));
    assert.equal(await db.verificationToken.count(), 0, "the reset link was used");

    assert.equal(await loginStatus(phone), 401, "the signed-in device is signed out");
    assert.equal(await attempt("203.0.113.3", EMAIL, "reset-password-999"), true, "the new password works");
  });
});

describe("sign-in attempt limits", () => {
  // The count starts over every quarter hour. If that is about to happen, wait for it, so it can't happen halfway through a test.
  const clearOfReset = async () => {
    const left = 15 * 60_000 - (Date.now() % (15 * 60_000));
    if (left < 45_000) await new Promise((r) => setTimeout(r, left + 500));
  };
  test("wrong passwords from one address don't lock out people at other addresses", { timeout: 120000 }, async () => {
    await clearOfReset();
    // 41 is one more than an address is allowed in 15 minutes.
    for (let i = 0; i < 41; i++) await attempt("203.0.113.66", `nobody${i}@example.test`, "wrong-password");
    assert.equal(await attempt("198.51.100.20", EMAIL, PASSWORD), true, "the real user at another address signs in");
    assert.equal(await attempt("203.0.113.66", EMAIL, PASSWORD), false, "the address that sent them is blocked");
  });

  test("wrong passwords for one account lock that account, from any address", { timeout: 120000 }, async () => {
    await clearOfReset();
    // 8 is what an account is allowed in 15 minutes; each try comes from a different address.
    for (let i = 0; i < 8; i++) assert.equal(await attempt(`203.0.113.${100 + i}`, EMAIL, "wrong-password"), false);
    assert.equal(await attempt("198.51.100.30", EMAIL, PASSWORD), false, "even the right password is refused for now");
    assert.equal(await attempt("198.51.100.31", "someone-else@example.test", "anything"), false);
  });
});

describe("settings", () => {
  test("the settings action saves real settings and refuses anything else", { timeout: 90000 }, async () => {
    const page = await device();
    await signInWithForm(page, PASSWORD);
    const action = serverActionId("updateCalendarPreferences");
    // Call the server action the way any browser can: one argument, any JSON.
    const save = async (input) => {
      const res = await page.request.post(BASE + "/settings", { headers: { "Next-Action": action, "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component" }, data: JSON.stringify([input]) });
      return res.text();
    };
    const prefs = async () => (await db.userPreferences.findFirst()).timeFormat;

    assert.doesNotMatch(await save({ timeFormat: "24h" }), /"error"/);
    assert.equal(await prefs(), "24h");
    for (const bad of [
      { user: { update: { isAdmin: true } } },
      { userId: null, user: { create: { email: "x@example.test", isAdmin: true } } },
      { timeFormat: "25h" },
      { customLocation: { label: "Teaneck", lat: 400, lng: 0, tzid: "America/New_York" } },
      { customLocation: { label: "Teaneck", lat: 40, lng: -74, tzid: "America/New_York", extra: { user: { update: { isAdmin: true } } } } },
      { customLocation: "Teaneck" },
      { missedBehavior: "ignore" },
    ]) assert.match(await save(bad), /Those settings could not be saved\./, JSON.stringify(bad));

    assert.equal(await prefs(), "24h");
    assert.doesNotMatch(await save({ customLocation: { label: "Teaneck, NJ", lat: 40.89, lng: -74.01, tzid: "America/New_York" } }), /"error"/);
    assert.equal((await db.userPreferences.findFirst()).customLocationLabel, "Teaneck, NJ");
    assert.doesNotMatch(await save({ customLocation: null }), /"error"/);
    assert.equal((await db.userPreferences.findFirst()).customLocationLabel, null, "null clears it");
    assert.equal((await db.user.findFirst()).isAdmin, false);
    assert.equal(await db.user.count(), 1);
  });
});
