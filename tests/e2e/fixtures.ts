import { randomUUID } from "node:crypto";
import { test, expect, type Page, type Browser } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL || !new URL(process.env.DATABASE_URL).pathname.endsWith("_e2e")) {
  throw new Error("Use a disposable *_e2e database for workflow tests.");
}
export const db = new PrismaClient();
export async function seedAccount(options: { onboardingComplete?: boolean } = {}) {
  const password = "Workflow-Password-123!";
  const user = await db.user.create({ data: {
    id: randomUUID(), email: `workflow-${randomUUID()}@example.test`, displayName: "Workflow Tester",
    passwordHash: await bcrypt.hash(password, 10), onboardingComplete: options.onboardingComplete ?? true,
    preferences: { create: {} },
  } });
  return { ...user, password };
}
export async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto("/auth/sign-in?callbackUrl=%2Fsettings");
  await page.getByPlaceholder("Email address").fill(account.email);
  await page.getByPlaceholder("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/(settings|onboarding)(\?|$)/);
}
export async function freshPage(browser: Browser) {
  const context = await browser.newContext({ baseURL: "http://localhost:3100", timezoneId: "UTC" });
  return { context, page: await context.newPage() };
}
export async function seedGoal(userId: string, values: Record<string, unknown> = {}) {
  return db.goal.create({ data: { id: randomUUID(), userId, title: "Workflow goal", cadence: "daily", measure: "binary", status: "ongoing", ...values } });
}
test.afterAll(async () => { await db.$disconnect(); });
export { test, expect, randomUUID };
