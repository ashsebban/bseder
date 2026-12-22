import { test, expect, db, randomUUID, seedAccount, seedGoal, signIn, freshPage } from "./fixtures";

test("signup and onboarding persist starter goals before planner hydration", async ({ page, browser }) => {
  const email = `signup-${randomUUID()}@example.test`, password = "Workflow-Password-123!";
  await page.goto("/auth/sign-up");
  await page.getByPlaceholder("Your name").fill("First Workflow");
  await page.getByPlaceholder("Email address").fill(email);
  await page.getByPlaceholder("Password (min. 8 characters)").fill(password);
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByRole("button", { name: "Set up my planner" }).click();
  await page.getByPlaceholder("Your name").fill("First Workflow");
  await page.getByRole("button", { name: "Next →", exact: true }).click();
  await page.getByRole("button", { name: "Next →", exact: true }).click();
  await page.getByRole("button", { name: /^Template/ }).click();
  await page.getByRole("button", { name: "Add", exact: true }).first().click();
  await page.getByRole("button", { name: "Review selected goals" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.route("**/api/goals", route => route.request().method() === "GET" && route.request().headers().referer?.includes("/planner") ? route.abort() : route.continue());
  await page.getByRole("button", { name: "Go to my planner →" }).click();
  await expect(page).toHaveURL(/\/planner/);
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  expect(user.onboardingComplete).toBe(true);
  expect(await db.goal.count({ where: { userId: user.id, deletedAt: null } })).toBe(1);
  const other = await freshPage(browser);
  try { await signIn(other.page, { email, password }); expect((await (await other.page.request.get("/api/goals")).json()).goals).toHaveLength(1); }
  finally { await other.context.close(); }
});

for (const workspace of ["goals", "planner"]) {
  test(`${workspace} cannot save an empty snapshot before delayed server hydration`, async ({ page }) => {
    const account = await seedAccount(), goal = await seedGoal(account.id, { title: "Keep server data" });
    await signIn(page, account);
    const writes: string[] = []; let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route(/\/api\/(goals|assignments|planner-sync)$/, async route => {
      if (route.request().method() === "GET") await gate; else writes.push(route.request().postData() ?? "");
      await route.continue();
    });
    try {
      await page.goto(`/${workspace}`, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(2800); expect(writes).toEqual([]);
      expect((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).deletedAt).toBeNull();
    } finally { release(); }
    await expect(page.getByText(goal.title, { exact: true }).first()).toBeVisible();
  });
}

test("failed hydration never overwrites the server with empty local data", async ({ page }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id);
  await signIn(page, account); const writes: string[] = [];
  await page.route(/\/api\/(goals|assignments|planner-sync)$/, async route => {
    if (route.request().method() === "GET") await route.fulfill({ status: 503, json: { error: "Test outage" } });
    else { writes.push(route.request().postData() ?? ""); await route.continue(); }
  });
  await page.goto("/goals"); await page.waitForTimeout(2800); expect(writes).toEqual([]);
  expect((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).deletedAt).toBeNull();
});

test("stale browser cache cannot resurrect a remotely deleted goal", async ({ page }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id, { title: "Remote deletion" });
  await signIn(page, account); await page.goto("/goals", { waitUntil: "networkidle" });
  await expect(page.getByText(goal.title, { exact: true }).first()).toBeVisible();
  await page.goto("/settings", { waitUntil: "networkidle" });
  await db.goal.update({ where: { id: goal.id }, data: { deletedAt: new Date() } });
  await page.goto("/goals", { waitUntil: "networkidle" });
  await expect(page.getByText(goal.title, { exact: true })).toHaveCount(0);
  await page.waitForTimeout(2500); expect((await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).deletedAt).not.toBeNull();
});

test("Goals binary completion and undo persist to the assignment ledger", async ({ page, browser }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id);
  await signIn(page, account); await page.goto("/goals", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Mark done", exact: true }).first().click();
  await expect.poll(() => db.assignment.count({ where: { goalId: goal.id, completed: true, deletedAt: null } })).toBe(1);
  const other = await freshPage(browser);
  try { await signIn(other.page, account); expect((await (await other.page.request.get("/api/goals")).json()).goals[0].completedDates).toHaveLength(1); }
  finally { await other.context.close(); }
  await page.getByRole("button", { name: "Done", exact: true }).first().click();
  await expect.poll(() => db.assignment.count({ where: { goalId: goal.id, completed: true, deletedAt: null } })).toBe(0);
});

test("profile edits persist and account deletion invalidates another browser", async ({ page, browser }) => {
  const account = await seedAccount(); await signIn(page, account);
  await page.getByPlaceholder("Your name").fill("Updated Workflow");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByText("Profile updated.")).toBeVisible();
  const other = await freshPage(browser);
  try {
    await signIn(other.page, account); await expect(other.page.getByPlaceholder("Your name")).toHaveValue("Updated Workflow");
    await page.getByRole("button", { name: "Delete my account" }).click();
    await page.getByRole("button", { name: "Yes, delete everything" }).click();
    await expect(page).toHaveURL(/\/auth\/sign-in/);
    expect((await other.page.request.get("/api/goals")).status()).toBe(401);
    expect(await db.user.findUnique({ where: { email: account.email } })).toBeNull();
    expect((await db.user.findUniqueOrThrow({ where: { id: account.id } })).deletedAt).not.toBeNull();
  } finally { await other.context.close(); }
});

test("numeric progress increments and reductions survive immediate navigation", async ({ page }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id, { measure: "numeric", cadence: "weekly", target: 10, targetUnit: "pages" });
  await signIn(page, account); await page.goto("/goals", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Weekly", exact: true }).click();
  const edit = async (value: number) => {
    await page.getByRole("button", { name: "Update", exact: true }).first().click();
    await page.getByRole("spinbutton").fill(String(value)); await page.getByRole("button", { name: "Confirm", exact: true }).click();
  };
  const amount = async () => (await db.assignment.aggregate({ where: { goalId: goal.id, completed: true, deletedAt: null }, _sum: { targetAmount: true } }))._sum.targetAmount ?? 0;
  await edit(3); await expect.poll(amount).toBe(3); await edit(1);
  await page.getByRole("link", { name: "Calendar", exact: true }).click(); await expect.poll(amount).toBe(1);
});

test("editing a title preserves metadata and milestones absent from the form", async ({ page }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id, { description: "Keep description", emoji: "📚", totalTarget: 120, milestones: { create: { id: randomUUID(), label: "Keep milestone", sortOrder: 0 } } });
  await signIn(page, account); await page.goto("/goals", { waitUntil: "networkidle" });
  await page.getByText(goal.title, { exact: true }).first().hover(); await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await page.getByPlaceholder("e.g. Wrap Tefillin").fill("Renamed workflow"); await page.getByRole("button", { name: "Update Goal", exact: true }).click();
  await expect.poll(async () => (await db.goal.findUniqueOrThrow({ where: { id: goal.id } })).title).toBe("Renamed workflow");
  const saved = await db.goal.findUniqueOrThrow({ where: { id: goal.id }, include: { milestones: { where: { deletedAt: null } } } });
  expect(saved).toMatchObject({ description: "Keep description", emoji: "📚", totalTarget: 120 }); expect(saved.milestones).toHaveLength(1);
});

test("stale completion cache cannot redo a server-side reopening", async ({ page }) => {
  const account = await seedAccount(), goal = await seedGoal(account.id);
  const row = await db.assignment.create({ data: { id: randomUUID(), userId: account.id, goalId: goal.id, date: new Date(), completed: true, status: "completed" } });
  await signIn(page, account); await page.goto("/goals", { waitUntil: "networkidle" }); await page.goto("/settings", { waitUntil: "networkidle" });
  await db.assignment.update({ where: { id: row.id }, data: { completed: false, status: "planned" } });
  await page.goto("/goals", { waitUntil: "networkidle" }); await page.waitForTimeout(2500);
  expect((await db.assignment.findUniqueOrThrow({ where: { id: row.id } })).completed).toBe(false);
});

test("a changed account cannot save another account's cached snapshot", async ({ page }) => {
  await signIn(page, await seedAccount());
  expect((await page.request.post("/api/planner-sync", { data: { expectedUserId: randomUUID(), goals: [], assignments: [] } })).status()).toBe(409);
});

test("password reset expires old tokens, consumes valid tokens and rejects reuse", async ({ page }) => {
  const account = await seedAccount(), expired = randomUUID(), token = randomUUID(), password = "New-Workflow-Password-123!";
  await db.verificationToken.create({ data: { identifier: account.email, token: expired, expires: new Date(Date.now() - 60000) } });
  const reset = async (value: string) => {
    await page.goto(`/auth/reset-password?token=${value}&email=${encodeURIComponent(account.email)}`);
    await page.getByPlaceholder("New password (min. 8 characters)").fill(password); await page.getByPlaceholder("Confirm new password").fill(password);
    await page.getByRole("button", { name: "Set new password" }).click();
  };
  await reset(expired); await expect(page.getByText("This reset link has expired. Please request a new one.")).toBeVisible();
  await db.verificationToken.create({ data: { identifier: account.email, token, expires: new Date(Date.now() + 60000) } });
  await reset(token); await expect(page).toHaveURL(/\/auth\/sign-in\?reset=1/); expect(await db.verificationToken.findUnique({ where: { token } })).toBeNull();
  await reset(token); await expect(page.getByText("Invalid or expired reset link.")).toBeVisible(); await signIn(page, { ...account, password });
});

test("custom location and preferences survive stale cache and fresh browsers", async ({ page, browser }) => {
  const account = await seedAccount(), customLocation = { lat: 31.778, lng: 35.235, tzid: "Asia/Jerusalem", label: "Workflow Jerusalem" };
  await db.userPreferences.update({ where: { userId: account.id }, data: { locationKey: "zip", customLocation, timeFormat: "24h" } });
  await page.addInitScript(id => localStorage.setItem(`planner.calendar-preferences.v1::${id}`, JSON.stringify({ locationKey: "los-angeles-ca", timeFormat: "12h" })), account.id);
  await signIn(page, account); await page.goto("/settings?tab=my-judaism"); await expect(page.getByText(customLocation.label, { exact: true })).toBeVisible();
  expect(await page.evaluate(id => JSON.parse(localStorage.getItem(`planner.calendar-preferences.v1::${id}`) ?? "{}"), account.id)).toMatchObject({ customLocation, timeFormat: "24h" });
  await page.getByRole("button", { name: "Calendar", exact: true }).click();
  await page.locator("select").filter({ has: page.locator('option[value="24h"]') }).selectOption("12h");
  await page.locator("select").filter({ has: page.locator('option[value="forgive"]') }).selectOption("forgive");
  await expect.poll(async () => (await db.userPreferences.findUniqueOrThrow({ where: { userId: account.id } })).missedBehavior).toBe("forgive");
  const other = await freshPage(browser);
  try { await signIn(other.page, account); await other.page.goto("/settings?tab=my-judaism"); await expect(other.page.getByText(customLocation.label, { exact: true })).toBeVisible(); }
  finally { await other.context.close(); }
});

test("ZIP lookup stores the coordinates' timezone rather than the browser timezone", async ({ page }) => {
  const account = await seedAccount(); await signIn(page, account);
  await page.route("https://api.zippopotam.us/us/10001", route => route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { places: [{ "place name": "New York", "state abbreviation": "NY", latitude: "40.75", longitude: "-73.997" }] } }));
  await page.goto("/settings?tab=my-judaism"); await page.getByRole("button", { name: "ZIP", exact: true }).click();
  await page.getByPlaceholder("ZIP code").fill("10001"); await page.getByRole("button", { name: "Look up", exact: true }).click();
  await expect.poll(async () => (await db.userPreferences.findUniqueOrThrow({ where: { userId: account.id } })).customLocation).toMatchObject({ lat: 40.75, lng: -73.997, tzid: "America/New_York" });
});

test("adding a minyan commits its schedule and location before leaving Shuls", async ({ page, browser }) => {
  const account = await seedAccount(); await signIn(page, account);
  await page.addInitScript(id => localStorage.setItem(`beseder.shuls.settings.v1::${id}`, JSON.stringify({ filters: { prayer: "maariv", nusach: "all", distanceMi: 5, showShulsWithoutTimes: true }, manualLocation: { lat: 34.05, lng: -118.25, label: "Workflow location" } })), account.id);
  const shul = { shulId: "workflow-shul", shulName: "Workflow Shul", address: "123 Workflow Road", lat: 34.06, lng: -118.24, nusach: "ashkenaz", distanceMiles: 0.5 };
  await page.route("**/api/minyanim?**", route => route.fulfill({ json: { shulGroups: [{ ...shul, occurrences: [{ ...shul, key: "workflow-minyan", prayer: "maariv", time: "23:30", minutesUntil: 60 }] }], _meta: { partial: false } } }));
  await page.route("**/api/shuls/conditions", route => route.fulfill({ json: { currentWeather: null, weather: null, routes: {} } }));
  await page.route("**/*.tile.openstreetmap.org/**", route => route.abort()); await page.goto("/shuls");
  await page.getByRole("button", { name: /^Add .* minyan$/ }).click(); await expect(page.getByRole("button", { name: "Minyan added", exact: true })).toBeVisible();
  const rows = await db.assignment.findMany({ where: { userId: account.id, deletedAt: null } }); expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ scheduledTime: "23:30", location: "Workflow Shul · 123 Workflow Road" });
  const other = await freshPage(browser);
  try { await signIn(other.page, account); expect((await (await other.page.request.get("/api/assignments")).json()).assignments[0]).toMatchObject({ scheduledTime: "23:30", location: rows[0].location }); }
  finally { await other.context.close(); }
});
