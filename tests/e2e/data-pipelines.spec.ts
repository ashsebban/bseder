import type { Page } from "@playwright/test";
import { test, expect, db, randomUUID, seedAccount, signIn } from "./fixtures";

const goal = <T extends object = object>(extra = {} as T) => ({ id: randomUUID(), title: "Pipeline goal", cadence: "daily", type: "binary", status: "ongoing", ...extra });
const assignment = <T extends object = object>(goalId: string, extra = {} as T) => ({ id: randomUUID(), goalId, date: "2026-06-04", completed: false, ...extra });
async function account(page: Page) { const user = await seedAccount(); await signIn(page, user); await page.waitForLoadState("networkidle"); return user; }
async function put(page: Page, path: string, body: object, status = 200) {
  const response = await page.request.put(path, { data: body });
  expect(response.status(), await response.text()).toBe(status);
}
async function read(page: Page, resource: "goals" | "assignments") {
  const response = await page.request.get(`/api/${resource}`); expect(response.status()).toBe(200);
  return (await response.json())[resource] as Array<Record<string, unknown>>;
}

test("goal metadata, hierarchy, relations and milestone removal round-trip", async ({ page }) => {
  const user = await account(page);
  const parent = goal({ cadence: "project", title: "Parent" });
  const milestone = { id: randomUUID(), label: "First marker", markerAmount: 5 };
  const child = goal({ parentGoalId: parent.id, title: "Read משנה", description: "Keep metadata", emoji: "📚", type: "quantified", target: 12, totalTarget: 120, targetUnit: "pages", activeDays: ["Mon", "Wed"], exclusions: ["Yom_Kippur"], milestones: [milestone] });
  await put(page, "/api/goals", { goals: [child, parent] });
  expect(await read(page, "goals")).toEqual(expect.arrayContaining([expect.objectContaining({ ...child, userId: user.id, milestones: [expect.objectContaining(milestone)] })]));
  await put(page, "/api/goals", { goals: [parent, { ...child, description: "Updated", milestones: [] }] });
  expect((await read(page, "goals")).find(g => g.id === child.id)).toMatchObject({ description: "Updated" });
  expect(await db.goalMilestone.count({ where: { goalId: child.id, deletedAt: null } })).toBe(0);
});

test("malformed full goal snapshots cannot delete earlier records", async ({ page }) => {
  await account(page); const original = goal();
  await put(page, "/api/goals", { goals: [original] });
  await put(page, "/api/goals", { goals: [goal(), { id: randomUUID(), title: "Invalid" }] }, 400);
  expect(await read(page, "goals")).toEqual([expect.objectContaining(original)]);
});

test("foreign goal and milestone IDs cannot overwrite another account", async ({ page, browser }) => {
  const owner = await account(page); const protectedGoal = goal({ milestones: [{ id: randomUUID(), label: "Owned" }] });
  await put(page, "/api/goals", { goals: [protectedGoal] });
  const context = await browser.newContext({ baseURL: "http://localhost:3100" });
  try {
    const other = await context.newPage(); await account(other);
    const ownGoal = goal(); await put(other, "/api/goals", { goals: [ownGoal] });
    await put(other, "/api/goals", { goals: [{ ...protectedGoal, title: "Overwrite" }] }, 403);
    await put(other, "/api/goals", { goals: [{ ...ownGoal, milestones: protectedGoal.milestones }] }, 403);
    expect(await read(other, "goals")).toEqual([expect.objectContaining(ownGoal)]);
    expect((await db.goal.findUniqueOrThrow({ where: { id: protectedGoal.id } })).userId).toBe(owner.id);
    expect(await read(page, "goals")).toEqual([expect.objectContaining({ id: protectedGoal.id, title: protectedGoal.title })]);
  } finally { await context.close(); }
});

test("two accounts save the same built-in goal and generated occurrence independently", async ({ page, browser }) => {
  const first = await account(page); const shared = goal({ id: "__pack_tefillin__", title: "Tefillin", source: "preset" });
  await put(page, "/api/goals", { goals: [shared] });
  const occurrence = assignment(shared.id, { id: `generated:${shared.id}:2026-06-04`, completed: true, completedAt: "09:30" });
  await put(page, "/api/assignments", { assignments: [occurrence] });
  const context = await browser.newContext({ baseURL: "http://localhost:3100" });
  try {
    const other = await context.newPage(); const second = await account(other);
    await put(other, "/api/goals", { goals: [{ ...shared, title: "My Tefillin" }] });
    await put(other, "/api/assignments", { assignments: [occurrence] });
    expect((await read(page, "goals"))[0]).toMatchObject({ id: shared.id, title: "Tefillin" });
    expect((await read(other, "goals"))[0]).toMatchObject({ id: shared.id, title: "My Tefillin" });
    expect(await db.goal.count({ where: { userId: { in: [first.id, second.id] } } })).toBe(2);
    expect((await read(other, "assignments"))[0]).toMatchObject(occurrence);
  } finally { await context.close(); }
});

test("multiple same-day sessions preserve splits, skips, locations and rescheduling", async ({ page }) => {
  const user = await account(page); const rule = goal({ type: "quantified", target: 10 });
  await put(page, "/api/goals", { goals: [rule] });
  const group = randomUUID();
  const rows = [
    assignment(rule.id, { targetAmount: 3, completed: true, completedAt: "10:15", completedAfterWindow: true, sessionGroupId: group, location: "Workflow Shul" }),
    assignment(rule.id, { targetAmount: 7, sessionGroupId: group, scheduledTime: "11:00", durationMins: 30 }),
    assignment(rule.id, { skipped: true, replacedAutoDate: "2026-06-03", periodKey: "2026-05-31" }),
  ];
  await put(page, "/api/assignments", { assignments: rows });
  expect(await read(page, "assignments")).toEqual(expect.arrayContaining(rows.map(row => expect.objectContaining(row))));
  expect(await db.assignment.count({ where: { userId: user.id, deletedAt: null } })).toBe(3);
  await put(page, "/api/assignments", { assignments: [rows[0]] });
  expect(await read(page, "assignments")).toHaveLength(1);
  await put(page, "/api/assignments", { assignments: rows });
  expect(await read(page, "assignments")).toHaveLength(3);
});

test("invalid assignment snapshots preserve the last saved sessions", async ({ page }) => {
  await account(page); const rule = goal(); await put(page, "/api/goals", { goals: [rule] });
  const row = assignment(rule.id, { scheduledTime: "12:00" });
  await put(page, "/api/assignments", { assignments: [row] });
  await put(page, "/api/assignments", { assignments: [assignment(rule.id, { date: "2026-02-30" })] }, 400);
  expect(await read(page, "assignments")).toEqual([expect.objectContaining(row)]);
});

test("untouched virtual occurrences are omitted while acted-on generated rows persist", async ({ page }) => {
  await account(page); const rule = goal(); await put(page, "/api/goals", { goals: [rule] });
  const acted = assignment(rule.id, { id: `generated:${rule.id}:2026-06-04`, generated: true, completed: true });
  const virtual = assignment(rule.id, { id: `generated:${rule.id}:2026-06-05`, date: "2026-06-05", generated: true });
  await put(page, "/api/assignments", { assignments: [acted, virtual] });
  expect(await read(page, "assignments")).toEqual([expect.objectContaining({ id: acted.id, completed: true })]);
});

test("goal soft deletion and restoration preserve the saved rule", async ({ page }) => {
  await account(page); const rule = goal(); await put(page, "/api/goals", { goals: [rule] });
  await put(page, "/api/goals", { goals: [] }); expect(await read(page, "goals")).toEqual([]);
  await put(page, "/api/goals", { goals: [rule] }); expect(await read(page, "goals")).toEqual([expect.objectContaining(rule)]);
});

test("combined sync creates a goal and its first completion in one transaction", async ({ page }) => {
  const user = await account(page); const rule = goal(); const row = assignment(rule.id, { completed: true });
  const result = await page.request.post("/api/planner-sync", { data: { goals: [rule], assignments: [row], expectedUserId: user.id } });
  expect(result.status(), await result.text()).toBe(200);
  expect(await read(page, "assignments")).toEqual([expect.objectContaining(row)]);
  expect((await read(page, "goals"))[0].completedDates).toEqual([row.date]);
});

test("combined sync rolls back both snapshots on invalid references and rejects account changes", async ({ page }) => {
  const user = await account(page); const original = goal(); await put(page, "/api/goals", { goals: [original] });
  const invalid = await page.request.post("/api/planner-sync", { data: { goals: [goal()], assignments: [assignment(randomUUID())] } });
  expect(invalid.status()).toBe(400); expect(await read(page, "goals")).toEqual([expect.objectContaining(original)]);
  const changed = await page.request.post("/api/planner-sync", { data: { goals: [], assignments: [], expectedUserId: `${user.id}-other` } });
  expect(changed.status()).toBe(409); expect(await read(page, "goals")).toHaveLength(1);
});
