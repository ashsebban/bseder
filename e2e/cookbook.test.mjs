// Browser test: a recipe goes on a Shabbos meal and what's missing goes on the shopping list; people's own recipes are theirs.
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
async function signedIn(name) {
  const user = await db.user.create({ data: { email: name.toLowerCase() + "@example.test", displayName: name, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender: "female", locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "UTC" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', name.toLowerCase() + "@example.test");
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return { user, page };
}
const post = (page, body) => page.evaluate(async (body) => { const r = await fetch("/api/recipes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; }, body);
const titles = (page) => page.evaluate(async () => (await (await fetch("/api/recipes")).json()).recipes.map(r => `${r.title} / ${r.from}`));

test("a recipe goes on a meal, and what's missing goes on the shopping list", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: /^Shabbos lunch|^Friday night/ }).first().waitFor();
  await page.getByRole("link", { name: "Add from the cookbook" }).click();
  await page.waitForURL(/\/cookbook\?for=/);
  await page.getByText(/^Pick something for /).waitFor();
  await page.getByLabel("Dish category").selectOption("Eggs");
  await page.getByText("No recipes in this category yet.").waitFor();
  await page.getByLabel("Dish category").selectOption("Soup");
  await page.getByLabel("Search recipes").fill("parsnip");
  await page.getByRole("button", { name: /^Friday Night Chicken Soup/ }).click();
  await page.getByText(/This is a sample/).waitFor();
  await page.getByRole("button", { name: "Add to a Shabbos meal" }).click();
  await page.getByRole("button", { name: /^Add, with 7 to buy/ }).waitFor();
  await page.getByRole("checkbox", { name: "2 onions" }).uncheck({ force: true });
  await page.getByRole("button", { name: "Add, with 6 to buy" }).click();
  await page.getByText(/6 ingredients are on your shopping list/).waitFor();
  const plans = await db.shabbosPlan.findMany({ where: { userId: user.id } });
  const list = plans.find(p => p.endsOn === "shopping").data.shopping.map(i => i.text);
  assert.ok(list.includes("1 parsnip") && !list.includes("2 onions") && !list.includes("12 cups water"));
  await page.getByRole("link", { name: "Shopping list" }).click();
  // Removed by mistake, and put back.
  await page.getByRole("button", { name: /^1 parsnip, for/ }).click();
  await page.getByRole("button", { name: "Remove 1 parsnip" }).click();
  await page.getByText("Removed 1 parsnip").waitFor();
  assert.equal(await page.getByRole("checkbox", { name: "1 parsnip" }).count(), 0);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("checkbox", { name: "1 parsnip" }).waitFor({ state: "attached" });
  await page.getByRole("button", { name: /^1 parsnip, for/ }).click();
  await page.getByRole("link", { name: "Friday Night Chicken Soup" }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("link", { name: "Recipe for Friday Night Chicken Soup" }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
});

test("people write their own recipes, family can see them, and nobody else can", { timeout: 120000 }, async () => {
  const wife = await signedIn("Rivky"), husband = await signedIn("Dovid");
  await wife.page.goto(BASE + "/cookbook");
  await wife.page.getByRole("button", { name: "New" }).click();
  await wife.page.getByRole("button", { name: "Save recipe" }).click();
  await wife.page.getByText(/Give it a name/).waitFor();
  await wife.page.getByLabel("Name").fill("Potato kugel");
  await wife.page.getByLabel("Course", { exact: true }).selectOption("Sides");
  // One at a time, or a whole list pasted in.
  const form = wife.page.getByRole("region", { name: "New recipe" });
  await form.getByLabel("Amount").fill("1");
  await form.getByRole("button", { name: "1/2", exact: true }).click();
  await form.getByLabel("Measurement").selectOption("tsp");
  await form.getByLabel("Ingredient", { exact: true }).fill("sea salt");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await form.getByRole("button", { name: "Change 1 1/2 tsp sea salt" }).waitFor();
  await form.getByRole("button", { name: "Paste a whole list" }).click();
  assert.equal(await form.getByLabel(/^All the ingredients/).inputValue(), "1 1/2 tsp sea salt");
  await form.getByLabel(/^All the ingredients/).fill("• 6 potatoes\n• 4 eggs");
  await form.getByRole("button", { name: "Done with the list" }).click();
  // Still in the boxes when the recipe is saved.
  await form.getByLabel("Amount").fill("2");
  await form.getByLabel("Ingredient", { exact: true }).fill("onions");
  await wife.page.getByLabel("Step 1").fill("1. Grate.\n2. Bake."); // pasted
  await wife.page.getByLabel("Step 2").waitFor();
  await wife.page.getByRole("button", { name: "Save recipe" }).click();
  await wife.page.getByRole("button", { name: "Edit recipe" }).waitFor(); // only a saved recipe has it
  const saved = await db.recipe.findFirstOrThrow({ where: { userId: wife.user.id } });
  assert.deepEqual([saved.data.ingredients, saved.data.steps], [["6 potatoes", "4 eggs", "2 onions"], ["Grate.", "Bake."]]);

  assert.ok(!(await titles(husband.page)).some(t => t.startsWith("Potato kugel")), "a stranger doesn't see it");
  await db.shabbosShare.create({ data: { memberId: husband.user.id, ownerId: wife.user.id } });
  assert.ok((await titles(husband.page)).includes("Potato kugel / Rivky"));
  assert.equal((await post(husband.page, { action: "change", id: saved.id, recipe: { ...saved.data, title: "Mine" } })).status, 404, "seeing isn't changing");
  assert.equal((await post(husband.page, { action: "remove", id: saved.id })).status, 404);
  assert.equal((await post(wife.page, { action: "add", recipe: { ...saved.data, kind: "pork" } })).status, 400);
  await wife.page.getByRole("button", { name: "Delete" }).click();
  await wife.page.getByRole("button", { name: "Yes, delete" }).click();
  await wife.page.getByLabel("Search recipes").waitFor();
  assert.equal(await db.recipe.count(), 0);
});

test("two dishes that need the same thing make one line on the shopping list", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByLabel("Search recipes").waitFor();
  for (const [title, carrots] of [["Carrot kugel", "6 carrots"], ["Tzimmes", "4 carrots"]]) {
    const { status, body } = await post(page, { action: "add", recipe: { title, course: "Sides", kind: "pareve", serves: null, minutes: null, ingredients: [carrots], steps: ["Bake."], note: "" } });
    assert.equal(status, 200);
    await page.goto(BASE + "/cookbook?recipe=" + body.id);
    await page.getByRole("button", { name: "Add to a Shabbos meal" }).click();
    await page.getByRole("button", { name: "Add, with 1 to buy" }).click();
    await page.getByText(/1 ingredient is on your shopping list/).waitFor();
  }
  await page.goto(BASE + "/shopping");
  await page.getByRole("checkbox", { name: "10 carrots" }).waitFor({ state: "attached" });
  await page.getByText("1 to buy").waitFor();
  await page.getByText("2 dishes").click();
  await page.getByRole("link", { name: "Tzimmes 4 carrots" }).waitFor();
  await page.getByRole("button", { name: "Remove 10 carrots" }).click();
  await page.getByText("Nothing on the list yet.").waitFor();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("checkbox", { name: "10 carrots" }).check({ force: true });
  await page.getByText("In the cart (1)").waitFor();
  await page.waitForTimeout(1500); // it saves a moment after a change
  const list = await db.shabbosPlan.findFirstOrThrow({ where: { userId: user.id, endsOn: "shopping" } });
  assert.deepEqual(list.data.shopping.map(i => [i.text, i.done, i.recipe.title]), [["6 carrots", true, "Carrot kugel"], ["4 carrots", true, "Tzimmes"]], "each dish's own amount is kept");
});

test("a recipe is written on its own page, and leaving by mistake doesn't lose it", { timeout: 120000 }, async () => {
  const { page } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New" }).click();
  const form = page.getByRole("region", { name: "New recipe" });
  await form.getByLabel("Amount").fill("6");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await form.getByText("What is the 6 for?").waitFor();
  await form.getByLabel("Ingredient", { exact: true }).fill("carrots");
  await form.getByLabel("Ingredient", { exact: true }).press("Enter");
  await form.getByLabel("Name").fill("Salad");
  await page.goBack();
  await page.getByLabel("Search recipes").waitFor();
  await page.getByRole("button", { name: "New" }).click();
  await form.getByText(/what you wrote before/).waitFor();
  assert.equal(await form.getByLabel("Name").inputValue(), "Salad");
  await form.getByRole("button", { name: "Change 6 carrots" }).waitFor();
  await form.getByLabel("Step 1").pressSequentially("Chop.\nMix.");
  assert.equal(await form.getByLabel("Step 2").inputValue(), "Mix.");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await page.getByRole("button", { name: "Edit recipe" }).waitFor();
  // Back goes to the cookbook, not to the form, and the next recipe starts empty.
  await page.goBack();
  await page.getByLabel("Search recipes").waitFor();
  await page.getByRole("button", { name: "New" }).click();
  assert.equal(await form.getByLabel("Name").inputValue(), "");
});

test("dishes that can't be are not offered, and what is written sets and checks the kind", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New" }).click();
  const form = page.getByRole("region", { name: "New recipe" }), kind = form.getByLabel("Kind");
  await form.getByLabel("Course", { exact: true }).selectOption("Challah");
  assert.deepEqual(await kind.locator("option").allInnerTexts(), ["Pareve"]);
  await form.getByLabel("Course", { exact: true }).selectOption("Cholent");
  assert.deepEqual(await kind.locator("option").allInnerTexts(), ["Meat", "Pareve"]);
  const item = form.getByLabel("Ingredient", { exact: true });
  await item.fill("flanken");
  await item.press("Enter");
  await form.getByText("Flanken makes this a meat dish.").waitFor();
  assert.equal(await kind.inputValue(), "meat");
  await form.getByLabel("Name").fill("Cholent");
  await form.getByLabel("Step 1").fill("Cook it overnight.");
  // Still on the line when it's saved: it asks once, and saves the second time.
  await item.fill("butter");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await form.getByText("Flanken and butter can’t go in one dish. If it’s right, tap Save recipe again.").waitFor();
  assert.equal(await db.recipe.count(), 0);
  await form.getByRole("button", { name: "Save recipe" }).click();
  await page.getByRole("button", { name: "Edit recipe" }).waitFor();
  const { data } = await db.recipe.findFirstOrThrow({ where: { userId: user.id } });
  assert.deepEqual([data.kind, data.ingredients], ["meat", ["flanken", "butter"]]);
  assert.equal((await post(page, { action: "add", recipe: { ...data, kind: "dairy" } })).status, 400, "no dairy cholent, whoever asks");
});
