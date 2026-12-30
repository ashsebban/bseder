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
/** Search has a page of its own. */
const find = async (page, words) => { await page.getByRole("button", { name: "Search recipes" }).click(); await page.getByRole("searchbox", { name: "Search recipes" }).fill(words); };
const titles = (page) => page.evaluate(async () => (await (await fetch("/api/recipes")).json()).recipes.map(r => `${r.title} / ${r.from}`));

test("a recipe goes on a meal, and what's missing goes on the shopping list", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: /^Shabbos lunch|^Friday night/ }).first().waitFor();
  await page.getByRole("link", { name: "Add from the cookbook" }).click();
  await page.waitForURL(/\/cookbook\?for=/);
  await page.getByText(/^Pick something for /).waitFor();
  // A new kitchen is empty, and what Beseder has is in Browse.
  await page.getByText(/^Your kitchen is empty/).waitFor();
  await page.getByRole("button", { name: "Browse cookbooks" }).click();
  await page.getByText(/^Pick something for /).waitFor();
  await page.getByRole("button", { name: "Dairy", exact: true }).click();
  await page.getByRole("button", { name: "Baked Ziti", exact: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: /^All Challah/ }).count(), 0);
  await page.getByRole("button", { name: "Take off Dairy" }).click();
  await page.getByRole("searchbox", { name: "Search recipes" }).waitFor({ state: "detached" }); // nothing is picked anymore, so it's the front page again
  await find(page, "parsnip");
  await page.getByRole("button", { name: /^Friday Night Chicken Soup/ }).click();
  await page.getByText(/^From Beseder\. /).waitFor();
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
  await wife.page.getByRole("button", { name: "New recipe" }).click();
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
  await page.getByRole("button", { name: "New recipe" }).click();
  const form = page.getByRole("region", { name: "New recipe" });
  await form.getByLabel("Amount").fill("6");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  await form.getByText("What is the 6 for?").waitFor();
  await form.getByLabel("Ingredient", { exact: true }).fill("carrots");
  await form.getByLabel("Ingredient", { exact: true }).press("Enter");
  await form.getByLabel("Name").fill("Salad");
  await page.goBack();
  await page.getByLabel("Search recipes").waitFor();
  await page.getByRole("button", { name: "New recipe" }).click();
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
  await page.getByRole("button", { name: "New recipe" }).click();
  assert.equal(await form.getByLabel("Name").inputValue(), "");
});

test("dishes that can't be are not offered, and what is written sets and checks the kind", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New recipe" }).click();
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

const book = (page, body) => page.evaluate(async (body) => { const r = await fetch("/api/cookbooks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; }, body);
/** Beseder's own cookbooks are left out: everybody sees those. */
const kitchen = async (page) => { const all = await page.evaluate(async () => (await fetch("/api/recipes")).json()); return { ...all, cookbooks: all.cookbooks.filter(b => b.from !== "sample") }; };
const dish = (title) => ({ title, course: "Sides", kind: "pareve", serves: null, minutes: null, ingredients: ["6 carrots"], steps: ["Bake."], note: "" });

test("a star keeps a dish, and shows how many people starred it", { timeout: 120000 }, async () => {
  const wife = await signedIn("Rivky"), husband = await signedIn("Dovid");
  await db.shabbosShare.create({ data: { memberId: husband.user.id, ownerId: wife.user.id } });
  const { body: { id } } = await post(wife.page, { action: "add", recipe: dish("Tzimmes") });
  assert.equal((await post(husband.page, { action: "star", id, on: true })).status, 200);
  await wife.page.goto(BASE + "/cookbook");
  await wife.page.getByRole("button", { name: "Star Tzimmes, 1 so far" }).click();
  await wife.page.getByRole("button", { name: "Star Tzimmes, 2 so far", pressed: true }).waitFor();
  // The shelf slides sideways only, even while a cover is lifted.
  await wife.page.getByRole("button", { name: /^Starred/ }).hover();
  await wife.page.waitForTimeout(400);
  assert.equal(await wife.page.locator("section[aria-labelledby=cookbooks-title] ul").evaluate(row => row.scrollHeight - row.clientHeight), 0);
  await wife.page.getByRole("button", { name: /^Starred/ }).click();
  await wife.page.getByRole("heading", { name: "Tzimmes" }).waitFor();
  for (let i = 0; i < 20 && await db.recipeStar.count() < 2; i += 1) await wife.page.waitForTimeout(250);
  await wife.page.reload();
  await wife.page.getByRole("button", { name: "Star Tzimmes, 2 so far", pressed: true }).click();
  await wife.page.getByText("Tap the star on any dish to keep it here.").waitFor();
  // A dish they can't see can't be starred, and deleting a dish takes its stars along.
  const { body: { id: hidden } } = await post(wife.page, { action: "add", recipe: dish("Secret kugel"), seenBy: "me" });
  assert.equal((await post(husband.page, { action: "star", id: hidden, on: true })).status, 404);
  await post(wife.page, { action: "remove", id });
  assert.equal(await db.recipeStar.count(), 0);
});

test("mini cookbooks: a private dish is never in a shared one", { timeout: 120000 }, async () => {
  const wife = await signedIn("Rivky"), husband = await signedIn("Dovid"), stranger = await signedIn("Shira");
  await db.shabbosShare.create({ data: { memberId: husband.user.id, ownerId: wife.user.id } });
  const { body: { id: secret } } = await post(wife.page, { action: "add", recipe: dish("Secret kugel"), seenBy: "me" });
  assert.ok(!(await titles(husband.page)).some(t => t.startsWith("Secret kugel")), "private means private");

  // Not through the back door either: making it, adding to it, or sharing it later.
  assert.equal((await book(wife.page, { action: "add", name: "Moms Dishes", cover: "cherries", lettering: "hand", seenBy: "shared", recipeIds: [secret] })).status, 409);
  const { body: { id: shared } } = await book(wife.page, { action: "add", name: "Moms Dishes", cover: "cherries", lettering: "hand", seenBy: "shared", recipeIds: [] });
  assert.equal((await book(wife.page, { action: "dishes", id: shared, add: [secret], remove: [] })).status, 409);
  const { body: { id: own } } = await book(wife.page, { action: "add", name: "Experiments", cover: "cherries", lettering: "hand", seenBy: "me", recipeIds: [secret] });
  assert.equal((await book(wife.page, { action: "change", id: own, name: "Experiments", cover: "cherries", lettering: "hand", seenBy: "shared" })).status, 409);
  assert.deepEqual((await kitchen(husband.page)).cookbooks.map(b => [b.name, b.from]), [["Moms Dishes", "Rivky"]]);
  assert.deepEqual((await kitchen(stranger.page)).cookbooks, []);
  assert.equal((await book(husband.page, { action: "change", id: shared, name: "Mine", cover: "cherries", lettering: "hand", seenBy: "shared" })).status, 404, "seeing isn't changing");
  assert.equal((await kitchen(stranger.page)).recipes.some(r => r.id === secret), false);

  // On the page it asks first, and sharing the dish puts it in.
  await wife.page.goto(BASE + "/cookbook?recipe=" + secret);
  await wife.page.getByRole("button", { name: "In Experiments" }).click();
  await wife.page.getByRole("checkbox", { name: "Moms Dishes" }).check({ force: true }).catch(() => {}); // it stays unticked, and asks
  await wife.page.getByText(/is private, and “Moms Dishes” is shared/).waitFor();
  assert.equal((await db.recipe.findUniqueOrThrow({ where: { id: secret } })).seenBy, "me");
  await wife.page.getByRole("button", { name: "Share and add" }).click();
  await wife.page.getByRole("checkbox", { name: "Moms Dishes", checked: true }).waitFor({ state: "attached" });
  const seen = await kitchen(husband.page);
  assert.deepEqual(seen.cookbooks[0].recipeIds, [secret]);
  assert.ok(seen.recipes.some(r => r.id === secret));

  // Private again: it leaves the shared cookbook, and stays in the private one.
  await post(wife.page, { action: "change", id: secret, recipe: dish("Secret kugel"), seenBy: "me" });
  assert.deepEqual((await kitchen(wife.page)).cookbooks.map(b => [b.name, b.recipeIds.length]), [["Experiments", 1], ["Moms Dishes", 0]], "newest first");
  assert.deepEqual((await kitchen(husband.page)).cookbooks[0].recipeIds, []);
});

test("a new cookbook starts empty and is filled by choosing dishes", { timeout: 120000 }, async () => {
  const { page } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New cookbook" }).click();
  await page.getByRole("button", { name: "Things to try" }).click(); // its cover comes along
  assert.equal(await page.getByRole("button", { name: "Lemons" }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: "Stripes" }).click();
  await page.getByRole("button", { name: "Typewriter" }).click();
  await page.getByRole("button", { name: "Make it" }).click();
  await page.getByText("A brand new cookbook. What goes in first?").waitFor();
  await page.getByRole("button", { name: "Choose dishes" }).click();
  await page.getByRole("checkbox", { name: /^Friday Night Chicken Soup/ }).check({ force: true });
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByText("1 dish", { exact: true }).waitFor();
  await page.getByRole("button", { name: /^Friday Night Chicken Soup/ }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  await page.getByRole("heading", { name: "Things to try" }).waitFor();
  assert.deepEqual((({ cover, lettering }) => [cover, lettering])(await db.cookbook.findFirstOrThrow({})), ["stripes", "type"]);
  // A recipe written from inside a cookbook goes in it. Both are in the kitchen now, and nothing else is.
  await page.getByRole("button", { name: "Write a new one" }).click();
  await page.getByLabel("Name").fill("Lemon rice");
  await page.getByLabel("Ingredient", { exact: true }).fill("rice");
  await page.getByLabel("Step 1").fill("Cook.");
  await page.getByRole("button", { name: "Save recipe" }).click();
  await page.getByRole("button", { name: "In Things to try" }).waitFor();
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: /^All Mains, 1/ }).waitFor();
  assert.deepEqual(await page.locator("h3").allTextContents(), ["Friday Night Chicken Soup", "Lemon rice"].sort((a, b) => a === "Lemon rice" ? -1 : 1));
  await find(page, "parsnip");
  await page.getByRole("button", { name: /^Friday Night Chicken Soup/ }).waitFor();
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  await page.getByRole("button", { name: /^Things to try 2 dishes/ }).click();
  await page.getByRole("button", { name: "Edit cookbook" }).click();
  await page.getByRole("button", { name: "Delete this cookbook" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await page.getByLabel("Search recipes").waitFor();
  assert.equal(await db.cookbook.count(), 0);
});

test("a lot of dishes: narrowing down, sorting, and back to the same spot", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await db.recipe.createMany({ data: Array.from({ length: 30 }, (_, i) => ({ userId: user.id, data: { ...dish(`Dish ${i + 1}`), ...(i % 3 ? {} : { course: "Main", kind: "meat" }), minutes: 100 - i } })) });
  await db.cookbook.createMany({ data: Array.from({ length: 8 }, (_, i) => ({ userId: user.id, name: `Book ${i + 1}`, cover: "lemons", lettering: "round", seenBy: "me", recipeIds: [] })) });
  await page.goto(BASE + "/cookbook");
  // A row for each section. Picking a kind opens only those.
  await page.getByRole("button", { name: "All Sides, 20" }).waitFor();
  await page.getByRole("button", { name: "Meat", exact: true }).click();
  await page.getByRole("heading", { name: "Meat dishes" }).waitFor();
  assert.equal(await page.locator("section[aria-label='Meat dishes'] > ul h3").count(), 10);
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  // All of one section, sorted. The sorting is still there after opening a dish.
  await page.getByRole("button", { name: "All Sides, 20" }).click();
  await page.getByLabel("Sort by").selectOption("quick");
  const own = (await page.locator("h3").allTextContents()).filter(t => t.startsWith("Dish "));
  assert.deepEqual([own[0], own.length], ["Dish 30", 20]);
  // Opened from far down the page, the arrow back returns there.
  await page.getByRole("button", { name: "Dish 2", exact: true }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  await page.getByLabel("Sort by").waitFor();
  assert.ok(await page.evaluate(() => window.scrollY) > 500, "back where they were");
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  // Every cookbook at once, and Back from one of them returns to all of them.
  await page.getByRole("button", { name: "See all cookbooks" }).click();
  await page.getByRole("button", { name: /^Book 8/ }).click();
  await page.getByText("A brand new cookbook. What goes in first?").waitFor();
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  await page.getByRole("heading", { name: "Cookbooks" }).waitFor();
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  await find(page, "book 3");
  await page.getByRole("button", { name: /^Book 3/ }).click();
  await page.getByRole("button", { name: "Back to the cookbook" }).click();
  assert.equal(await page.getByRole("searchbox", { name: "Search recipes" }).inputValue(), "book 3", "the search is still there");
});

test("narrowing down: meat, then mains, then chicken, and Back one step at a time", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  const mains = [["Roast chicken", "meat"], ["Schnitzel", "meat"], ["Slow brisket", "meat"], ["Glazed duck", "meat"], ["Baked ziti", "dairy"], ["Yeshivish", "meat", "Cholent"], ["Lemon salmon", "pareve", "Fish"]];
  await db.recipe.createMany({ data: mains.map(([title, kind, course = "Main"]) => ({ userId: user.id, data: { ...dish(title), course, kind } })) });
  await page.goto(BASE + "/cookbook");
  const pick = (name) => page.getByRole("button", { name, exact: true }).click(), back = () => page.getByRole("button", { name: "Back to the cookbook" }).click();
  const theirs = async () => { const all = await page.locator("h3").allTextContents(); return mains.map(m => m[0]).filter(t => all.includes(t)); };
  await pick("Meat");
  await pick("Mains");
  await pick("Chicken");
  await page.getByRole("heading", { name: "Chicken", exact: true }).waitFor();
  assert.deepEqual(await theirs(), ["Roast chicken", "Schnitzel"]);
  // More of it in Browse, without going there.
  await page.getByRole("heading", { name: "In Browse" }).waitFor();
  await page.getByRole("button", { name: "Crispy Chicken Schnitzel", exact: true }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Take off Chicken" }).waitFor();
  // No dairy chicken, so it shows the dairy mains there are.
  await pick("Take off Meat");
  await pick("Dairy");
  await page.getByRole("heading", { name: "Mains", exact: true }).waitFor();
  assert.deepEqual(await theirs(), ["Baked ziti"]);
  await pick("Take off Dairy");
  await pick("Meat");
  await page.getByRole("heading", { name: "Chicken", exact: true }).waitFor();
  await back();
  await page.getByRole("heading", { name: "Mains", exact: true }).waitFor();
  await back();
  await page.getByRole("heading", { name: "Meat dishes" }).waitFor();
  await back();
  await page.getByRole("button", { name: "My kitchen", pressed: true }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Crispy Chicken Schnitzel", exact: true }).count(), 0, "Beseder's aren't in the kitchen");
  // Starred in Browse, it is.
  await pick("Browse");
  await find(page, "schnitzle"); // spelled wrong
  await page.getByRole("button", { name: "Star Crispy Chicken Schnitzel" }).click();
  await back();
  await pick("My kitchen");
  await page.getByRole("button", { name: "Crispy Chicken Schnitzel", exact: true }).waitFor();
});

test("a cookbook from Browse brings its dishes along, and a dish leads back to it", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook?tab=browse");
  await page.getByRole("button", { name: /^Weeknight Suppers/ }).click();
  await page.getByRole("button", { name: "Add to my kitchen" }).click();
  await page.getByText(/^It’s on your shelf/).waitFor();
  assert.deepEqual(await db.cookbookAdd.findMany({ where: { userId: user.id }, select: { cookbookId: true } }), [{ cookbookId: "beseder-weeknights" }]);
  await page.getByRole("button", { name: "Go to my kitchen" }).click();
  await page.getByRole("button", { name: "My kitchen", pressed: true }).waitFor();
  // All the filters at once. Nothing changes until they are done.
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Meat", exact: true }).click();
  await sheet.getByRole("button", { name: "30 minutes or less" }).click();
  await sheet.getByRole("button", { name: /^Show 1 dish/ }).click();
  await page.getByRole("button", { name: "Take off 30 minutes or less" }).waitFor();
  await page.getByRole("button", { name: "Backyard Burgers", exact: true }).click();
  await page.getByRole("button", { name: "From the cookbook Weeknight Suppers" }).click();
  await page.getByRole("button", { name: "Take it out" }).click();
  await page.getByRole("button", { name: "Add to my kitchen" }).waitFor();
  assert.equal(await db.cookbookAdd.count(), 0);
  await page.goto(BASE + "/cookbook");
  await page.getByText(/^Your kitchen is empty/).waitFor();
  assert.equal((await book(page, { action: "keep", id: "someone-elses", on: true })).status, 404);
});

test("cooking for more people, one step at a time", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await db.recipe.create({ data: { userId: user.id, data: { ...dish("Honey carrots"), serves: 8, ingredients: ["4 carrots", "1/4 cup honey"], steps: ["Slice the carrots.", "Pour the honey on top."] } } });
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "Honey carrots", exact: true }).click();
  await page.getByLabel("Serves").selectOption("16");
  await page.getByText("Pareve side dish for 16").waitFor();
  // What goes on the shopping list is for 16 too.
  await page.getByRole("button", { name: "Add to a Shabbos meal" }).click();
  await page.getByRole("checkbox", { name: "8 carrots" }).waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Start cooking" }).click();
  await page.getByRole("checkbox", { name: "½ cup honey" }).check({ force: true });
  await page.getByRole("button", { name: "Start cooking" }).click();
  await page.getByText("Slice the carrots.").waitFor();
  await page.getByRole("button", { name: "Next step" }).click();
  await page.getByText("Pour the honey on top.").waitFor();
  assert.match(await page.getByRole("region", { name: "Ingredients in this step" }).textContent(), /½ cup honey$/);
  // The phone went off and the page loaded again: same step, same number of people.
  await page.reload();
  await page.getByText("Step 2 of 2").waitFor();
  assert.match(await page.getByRole("region", { name: "Ingredients in this step" }).textContent(), /½ cup honey$/);
  await page.getByRole("button", { name: "All ingredients" }).click();
  assert.equal(await page.getByRole("checkbox", { name: "½ cup honey" }).isChecked(), true);
  await page.getByRole("button", { name: "Back to step 2" }).click();
  await page.getByRole("button", { name: "All done" }).click();
  await page.getByRole("heading", { name: "Steps" }).waitFor();
});

test("a pasted recipe fills in the page", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Rivky");
  await page.goto(BASE + "/cookbook");
  await page.getByRole("button", { name: "New recipe" }).click();
  await page.getByRole("button", { name: "Paste from a photo or message" }).click();
  await page.getByLabel("Pasted recipe").fill("Bubby's Brisket\nServes 10\n5 lb brisket\n3 onions\n1% cups red wine\nLay the onions in a pan and\nput the brisket on top.\nCover and bake 3 hours.");
  await page.getByText("Found 3 ingredients and 2 steps.").waitFor();
  await page.getByRole("button", { name: "Fill it in" }).click();
  await page.getByText("Check the amounts against the original").waitFor();
  await page.getByText("This looks misread: “1% cups red wine”").waitFor();
  assert.deepEqual([await page.getByLabel("Name").inputValue(), await page.getByLabel("Kind").inputValue(), await page.getByLabel("Serves").inputValue()], ["Bubby's Brisket", "meat", "10"]);
  assert.equal(await db.recipe.count(), 0, "nothing is saved until they say so");
  // Fixed by hand, then saved.
  await page.getByRole("button", { name: "Change 1% cups red wine" }).click();
  await page.getByLabel("Ingredient", { exact: true }).fill("cups red wine");
  await page.getByLabel("Amount").fill("1 1/2");
  await page.getByRole("button", { name: "Save recipe" }).click();
  await page.getByRole("button", { name: "Edit recipe" }).waitFor();
  const { data } = await db.recipe.findFirstOrThrow({ where: { userId: user.id } });
  assert.deepEqual([data.ingredients, data.steps], [["5 lb brisket", "3 onions", "1 1/2 cups red wine"], ["Lay the onions in a pan and put the brisket on top.", "Cover and bake 3 hours."]]);
});

test("your own version remembers the recipe it came from, and never changes it", { timeout: 120000 }, async () => {
  const wife = await signedIn("Rivky"), husband = await signedIn("Dovid"), stranger = await signedIn("Shira");
  await db.shabbosShare.create({ data: { memberId: husband.user.id, ownerId: wife.user.id } });
  const { body: { id } } = await post(wife.page, { action: "add", recipe: dish("Tzimmes") });
  await husband.page.goto(BASE + "/cookbook?recipe=" + id);
  await husband.page.getByRole("button", { name: "Make my own version" }).click();
  await husband.page.getByLabel("Name").fill("Tzimmes with raisins");
  await husband.page.getByRole("button", { name: "Save recipe" }).click();
  await husband.page.getByRole("button", { name: "Your version of Tzimmes from Rivky" }).click();
  await husband.page.getByRole("button", { name: "Make my own version" }).waitFor(); // only someone else's recipe has it
  const [mine] = await db.recipe.findMany({ where: { userId: husband.user.id } });
  assert.equal(mine.basedOn, id);
  assert.equal((await db.recipe.findUniqueOrThrow({ where: { id } })).data.title, "Tzimmes");
  // Once the original is private, the version stays and doesn't give away its name.
  await post(wife.page, { action: "change", id, recipe: dish("Secret tzimmes"), seenBy: "me" });
  assert.equal((await kitchen(husband.page)).recipes.find(r => r.id === mine.id).basedOn, undefined);
  // Nobody can point at a recipe they can't see.
  const { body: { id: sneaky } } = await post(stranger.page, { action: "add", recipe: dish("Mine"), basedOn: id });
  assert.equal((await db.recipe.findUniqueOrThrow({ where: { id: sneaky } })).basedOn, null);
});

test("a published cookbook: strangers can add it, and only its writer can take it back", { timeout: 180000 }, async () => {
  await db.contactMessage.deleteMany({});
  const writer = await signedIn("Rivky"), family = await signedIn("Dovid"), stranger = await signedIn("Shira"), late = await signedIn("Miri");
  await db.shabbosShare.create({ data: { memberId: family.user.id, ownerId: writer.user.id } });
  const { body: { id: kugel } } = await post(writer.page, { action: "add", recipe: dish("Secret kugel"), seenBy: "me" });
  const { body: { id: salad } } = await post(writer.page, { action: "add", recipe: dish("Bean salad"), seenBy: "shared" });
  const look = { name: "Our Table", cover: "wheat", lettering: "classic" };
  const { body: { id } } = await book(writer.page, { action: "add", ...look, seenBy: "me", recipeIds: [kugel, salad, "sample-hummus"] });
  const publish = { action: "publish", id, byline: "Rivky", about: "", credits: [] };
  assert.equal((await book(writer.page, publish)).status, 409, "a private dish doesn't go out without asking");
  assert.equal((await book(writer.page, { ...publish, byline: "Beseder" })).status, 400);
  assert.equal((await book(stranger.page, { ...publish, share: true })).status, 404, "only their own");
  assert.equal((await book(stranger.page, { action: "keep", id, on: true })).status, 404, "not before it's published");

  await writer.page.goto(BASE + "/cookbook?book=" + id);
  await writer.page.getByRole("button", { name: "Publish this cookbook" }).click();
  await writer.page.getByText(/1 dish by other people will come out/).waitFor();
  await writer.page.getByText(/is private now/).waitFor();
  await writer.page.getByLabel("Name on the cookbook").fill("Rivky from Lakewood");
  await writer.page.getByLabel("Who Secret kugel is from").fill("my mother");
  await writer.page.getByRole("button", { name: "Publish it" }).click();
  await writer.page.getByText("Check the box above first.").waitFor();
  await writer.page.getByRole("checkbox", { name: /^These are mine to share/ }).check({ force: true });
  await writer.page.getByRole("button", { name: "Publish it" }).click();
  await writer.page.getByText("It’s in Browse").waitFor();
  assert.deepEqual((await db.cookbook.findUniqueOrThrow({ where: { id } })).recipeIds, [kugel, salad]);

  // A stranger finds it, and sees the name on it, not the account's.
  await stranger.page.goto(BASE + "/cookbook?tab=browse");
  await stranger.page.getByRole("button", { name: /^Our Table/ }).click();
  await stranger.page.getByRole("button", { name: "Add to my kitchen" }).click();
  await stranger.page.getByRole("button", { name: "Go to my kitchen" }).click();
  await stranger.page.getByRole("button", { name: "Secret kugel", exact: true }).click();
  await stranger.page.getByText("From my mother").waitFor();
  await stranger.page.getByRole("button", { name: "From the cookbook Our Table" }).waitFor();
  const seenBy = await kitchen(stranger.page);
  assert.deepEqual(seenBy.cookbooks.map(b => [b.name, b.from, b.kept, b.adds]), [["Our Table", "Rivky from Lakewood", true, 1]]);
  assert.ok(!JSON.stringify(seenBy).includes("rivky@example.test") && !JSON.stringify(seenBy).includes(writer.user.id));
  assert.equal((await post(stranger.page, { action: "change", id: kugel, recipe: dish("Mine now") })).status, 404);
  assert.equal((await post(stranger.page, { action: "star", id: kugel, on: true })).status, 200);
  assert.deepEqual((await kitchen(family.page)).cookbooks.map(b => [b.name, b.from, !!b.far]), [["Our Table", "Rivky", false]], "family isn't a stranger");
  // Someone else's dish can't be slipped in later.
  await book(writer.page, { action: "dishes", id, add: ["sample-hummus"], remove: [] });
  assert.deepEqual((await db.cookbook.findUniqueOrThrow({ where: { id } })).recipeIds, [kugel, salad]);

  // Reported, and hidden by an admin only.
  await stranger.page.goto(BASE + "/cookbook?tab=browse&book=" + id);
  await stranger.page.getByRole("button", { name: "Report a problem" }).click();
  await stranger.page.getByLabel("What’s wrong with it?").fill("Copied from a book");
  await stranger.page.getByRole("button", { name: "Send", exact: true }).click();
  await stranger.page.getByText("Thank you. We’ll look at it.").waitFor();
  assert.match((await db.contactMessage.findFirstOrThrow({})).message, /Our Table[^]*Copied from a book/);
  assert.equal((await book(stranger.page, { action: "hide", id, on: true })).status, 404);
  await db.user.update({ where: { id: late.user.id }, data: { isAdmin: true } });
  assert.equal((await book(late.page, { action: "hide", id, on: true })).status, 200);
  assert.deepEqual((await kitchen(stranger.page)).cookbooks, []);
  assert.equal((await book(writer.page, { ...publish, share: true })).status, 403);
  await book(late.page, { action: "hide", id, on: false });
  await db.user.update({ where: { id: late.user.id }, data: { isAdmin: false } });

  // Taken down: whoever added it keeps it, and nobody new finds it, link or no link.
  await book(writer.page, { action: "unpublish", id });
  assert.equal((await kitchen(stranger.page)).cookbooks.length, 1);
  assert.deepEqual((await kitchen(late.page)).cookbooks, []);
  assert.equal((await late.page.evaluate(async (id) => (await (await fetch("/api/recipes?book=" + id)).json()).cookbooks.some(b => b.id === id), id)), false);
  assert.equal((await book(late.page, { action: "keep", id, on: true })).status, 404);
  assert.equal((await post(late.page, { action: "star", id: kugel, on: true })).status, 404);
  // A dish that turns private leaves everyone, and so does the cookbook.
  await post(writer.page, { action: "change", id: kugel, recipe: dish("Secret kugel"), seenBy: "me" });
  assert.ok(!(await titles(stranger.page)).some(t => t.startsWith("Secret kugel")));
  await book(writer.page, { action: "change", id, ...look, seenBy: "me" });
  assert.deepEqual((await kitchen(stranger.page)).cookbooks, []);
});

test("a link to a cookbook still works after signing in", { timeout: 120000 }, async () => {
  const user = await db.user.create({ data: { email: "guest@example.test", displayName: "Guest", passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender: "female", locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } })).newPage();
  await page.goto(BASE + "/cookbook?tab=browse&book=beseder-soup-pot");
  await page.fill('input[type="email"]', "guest@example.test");
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.getByRole("button", { name: "Add to my kitchen" }).waitFor();
  assert.match(page.url(), /book=beseder-soup-pot/);
});
