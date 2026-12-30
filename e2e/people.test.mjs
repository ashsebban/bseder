// Browser test: the directory of people. Chavrusas and guests are in it by themselves, families are counted, and nobody else sees it.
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
  await db.user.deleteMany({});
});
async function signedIn(name) {
  const user = await db.user.create({ data: { email: name.toLowerCase() + "@example.test", displayName: name, passwordHash: await bcrypt.hash(PASSWORD, 12), onboardingComplete: true } });
  await db.userPreferences.create({ data: { userId: user.id, gender: "male", locationKey: "new-york" } });
  const page = await (await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, timezoneId: "America/New_York" })).newPage();
  await page.goto(BASE + "/auth/sign-in");
  await page.fill('input[type="email"]', user.email);
  await page.fill('input[type="password"]', PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/planner/, { timeout: 15000 });
  return { user, page };
}
const call = (page, path, body) => page.evaluate(async ([path, body]) => { const r = await fetch(path, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}); return { status: r.status, body: await r.json() }; }, [path, body]);
const people = async page => (await call(page, "/api/people")).body.people;
const slots = [0, 1, 2, 3, 4, 5, 6].map(day => ({ day, time: "20:00" }));
const details = { partnerName: "John Doe", subject: "Makkos", unit: "amud", perSession: 2, total: 46, already: 0, slots, minutes: 45 };
const card = (id, name, more = {}) => ({ id, name, phone: "", allergies: "", status: "", relationships: "", notes: "", visited: "", photo: "", tags: [], ...more });

test("a chavrusa comes for Shabbos with his wife and three kids", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Asher");
  assert.equal((await call(page, "/api/chavrusas", { action: "create", zone: "America/New_York", details })).status, 200);
  await page.goto(BASE + "/people");
  await page.getByRole("button", { name: /^John Doe Chavrusa/ }).click();
  await page.getByRole("button", { name: "Edit John Doe" }).click();
  await page.getByLabel("Allergies", { exact: true }).fill("Sesame");
  await page.getByRole("button", { name: "Neighbor", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.getByRole("button", { name: "Add family" }).click();
  for (let i = 0; i < 3; i += 1) await page.getByRole("button", { name: "One more" }).click();
  await page.getByRole("button", { name: "Add someone by name" }).click();
  await page.getByLabel("Search people").fill("Jane Doe");
  await page.getByRole("button", { name: /^Add Jane Doe/ }).click();
  await page.getByRole("button", { name: "Wife", exact: true }).click();
  await page.getByText("Inviting John brings Jane too").waitFor();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("region", { name: "They come together" }).getByText("Jane Doe").waitFor();
  await page.getByRole("region", { name: "They come together" }).getByText("3 kids").waitFor();
  await page.getByRole("button", { name: "Plan a Shabbos meal" }).click();
  await page.getByRole("button", { name: "Add 5 people" }).click();
  await page.getByText(/That makes 5 guests/).waitFor();
  await page.getByRole("link", { name: "See the meal" }).click();
  await page.getByRole("button", { name: /^Friday night 5 guests/ }).waitFor();
  await page.getByRole("button", { name: "John Doe and 3 more, has allergies" }).waitFor();

  const plan = JSON.stringify((await db.shabbosPlan.findFirstOrThrow({ where: { userId: user.id, endsOn: { lt: "9" } } })).data);
  assert.ok(plan.includes("John Doe") && !plan.includes("Sesame") && !plan.includes("Neighbor"), "the plan has names and a number, nothing private");
  assert.deepEqual((await people(page)).map(p => [p.name, p.learning.length, !!p.coming]), [["Jane Doe", 0, true], ["John Doe", 1, true]]);
});

test("a Shabbos guest becomes a chavrusa on the same card", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Asher");
  await db.shabbosPlan.create({ data: { userId: user.id, endsOn: "2026-12-05", data: { meals: [{ id: "night-0", guests: [{ id: "old", name: "Sam Gold" }], dishes: [] }], shopping: [] } } });
  await page.goto(BASE + "/people");
  await page.getByRole("button", { name: /^Sam Gold/ }).click();
  await page.getByRole("button", { name: "Learn", exact: true }).click();
  await page.waitForURL(/\/chavrusas/);
  await page.getByRole("dialog").getByText("Sam Gold", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByRole("button", { name: /^Sam Gold/ }).click();
  await page.getByRole("link", { name: "Open Sam Gold’s card" }).click();
  await page.getByRole("button", { name: "Tags: Chavrusa, Guest" }).waitFor();
  assert.equal((await people(page)).length, 1);
  await call(page, "/api/people", { action: "save", card: card("old", "Sammy", { tags: ["Neighbor"] }) });
  const [c] = (await call(page, "/api/chavrusas")).body.chavrusas;
  assert.deepEqual([c.name, c.fullName, c.hasCard], ["Sammy", "Sam Gold", true], "a new name on the card shows with the chavrusa too");
});

test("someone in People is picked while typing, and isn't added twice", { timeout: 90000 }, async () => {
  const { page } = await signedIn("Asher");
  await call(page, "/api/people", { action: "save", card: card("j", "Jordan Levy", { tags: ["Neighbor"] }) });
  await page.goto(BASE + "/chavrusas?new=1");
  await page.getByLabel("Search people").fill("jor");
  await page.getByRole("button", { name: /^Jordan Levy/ }).click();
  await page.getByRole("button", { name: "Sun", exact: true }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  await page.getByRole("button", { name: /^Jordan Levy/ }).waitFor();
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: "Add guests" }).click();
  await page.getByLabel("Search people").fill("jor");
  await page.getByRole("button", { name: /^Jordan Levy/ }).click();
  await page.getByRole("button", { name: /^Jordan Levy/, pressed: true }).click();
  await page.getByRole("button", { name: /^Jordan Levy/, pressed: false }).click(); // off, and on again
  await page.getByRole("button", { name: "Done, 1 guest" }).click();
  await page.getByRole("button", { name: /^Friday night 1 guest/ }).waitFor();
  for (let i = 0; i < 40 && !(await people(page))[0].coming; i += 1) await page.waitForTimeout(250);
  const all = await people(page);
  assert.deepEqual([all.length, all[0].learning.length, !!all[0].coming], [1, 1, true]);
});

test("a bochur eats out: whose house, how to get there, and what to bring", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Asher");
  await db.shabbosPlan.create({ data: { userId: user.id, endsOn: "2026-12-05", data: { meals: [{ id: "night-0", host: { id: "old", name: "Rabbi Katz" }, guests: [], dishes: [] }], shopping: [] } } });
  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: "Eating out" }).click();
  await page.getByRole("button", { name: "Rabbi Katz" }).click();
  await page.getByRole("button", { name: /^Friday night At Rabbi Katz’s/ }).waitFor();
  await page.getByLabel("Something to bring").fill("Wine");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: /^Friday night At Rabbi Katz’s · 1 to bring/ }).waitFor();
  await page.getByRole("button", { name: "Eating at Rabbi Katz’s" }).click();
  await page.getByRole("button", { name: "Add their address" }).click();
  await page.getByLabel("Address").fill("12 Main St");
  await page.getByRole("button", { name: "Save", exact: true }).first().click();
  await page.getByRole("button", { name: "Tags: Host" }).waitFor();
  assert.ok((await page.getByRole("link", { name: /12 Main St/ }).getAttribute("href")).includes("travelmode=walking"));

  // From his card, lunch is there too.
  await page.getByRole("button", { name: "Plan a Shabbos meal" }).click();
  await page.getByRole("button", { name: "You’re going" }).click();
  await page.getByRole("button", { name: "Shabbos lunch" }).click();
  await page.getByRole("button", { name: "Eat there" }).click();
  await page.getByText("Shabbos lunch is at Rabbi Katz’s.").waitFor();
  await page.getByRole("link", { name: "See the meal" }).click();
  await page.getByRole("button", { name: /^Shabbos lunch At Rabbi Katz’s/ }).waitFor();
  const { meals } = (await db.shabbosPlan.findFirstOrThrow({ where: { userId: user.id, endsOn: { gt: "2026-12-05", lt: "9" } } })).data;
  assert.deepEqual(meals.map(m => [m.id, m.host.name, m.dishes.length]), [["night-0", "Rabbi Katz", 1], ["day-0", "Rabbi Katz", 0]]);
  assert.equal(JSON.stringify(meals).includes("Main St"), false, "the address stays on the card");

  await page.getByRole("button", { name: "Eating at Rabbi Katz’s" }).click();
  await page.getByRole("button", { name: "Eating at home instead" }).click();
  await page.getByRole("button", { name: "Add guests" }).waitFor();
});

test("tagging from a card and from the list, and taking everyone with a tag to a meal", { timeout: 120000 }, async () => {
  const { page } = await signedIn("Asher");
  for (const [id, name] of [["a", "Avi"], ["b", "Batya"], ["c", "Chaim"]]) await call(page, "/api/people", { action: "save", card: card(id, name) });
  await page.goto(BASE + "/people?who=a");
  await page.getByRole("button", { name: "Tags: none" }).click();
  await page.getByRole("button", { name: "Vegetarian" }).click();
  await page.getByLabel("Your own tag").fill("chavrusa");
  await page.keyboard.press("Enter");
  await page.getByText("Beseder adds “Chavrusa” by itself.").waitFor();
  await page.getByLabel("Your own tag").fill("Poker night");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: "Poker night", pressed: true }).waitFor();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Tags: Poker night, Vegetarian" }).waitFor();

  await page.getByRole("button", { name: "Back to people" }).click();
  await page.getByRole("button", { name: "Tag people" }).click();
  await page.getByRole("button", { name: "Neighbor" }).click();
  await page.getByRole("button", { name: "Batya" }).click();
  await page.getByRole("button", { name: "Chaim" }).click();
  await page.getByRole("button", { name: "Done, 2 people" }).click();
  await page.getByRole("button", { name: "All to a meal" }).click();
  await page.getByRole("button", { name: "Add 2 people" }).click();
  await page.getByText(/That makes 2 guests/).waitFor();
  assert.deepEqual((await people(page)).map(p => p.tags), [["Vegetarian", "Poker night"], ["Neighbor"], ["Neighbor"]]);
  assert.equal((await call(page, "/api/people", { action: "tag", tag: "Super guest", ids: ["a"], on: true })).status, 400, "the app decides who is a super guest");
  await call(page, "/api/people", { action: "tag", tag: "Neighbor", ids: ["b", "nobody"], on: false });
  assert.deepEqual((await people(page)).map(p => p.tags.length), [2, 0, 1]);
});

test("removing someone clears what was written, old meals don't bring them back, and Undo does", { timeout: 90000 }, async () => {
  const { page, user } = await signedIn("Asher");
  await db.shabbosPlan.create({ data: { userId: user.id, endsOn: "2026-12-05", data: { meals: [{ id: "night-0", guests: [{ id: "old", name: "Sam Gold" }], dishes: [] }], shopping: [] } } });
  await call(page, "/api/people", { action: "save", card: card("old", "Sam Gold", { notes: "Private words" }) });
  await call(page, "/api/people", { action: "relate", ties: [{ of: "old", who: { id: "w", name: "Shira Gold" }, kind: "spouse", gender: "f", together: true }] });
  await call(page, "/api/people", { action: "kids", id: "old", count: 2 });
  await page.goto(BASE + "/people?who=old&edit=1");
  await page.getByRole("button", { name: "Remove from People" }).click();
  await page.getByRole("button", { name: "Yes, remove" }).click();
  await page.getByRole("button", { name: "Shira Gold" }).waitFor();
  assert.equal(JSON.stringify(await db.person.findMany({ where: { userId: user.id } })).includes("Private words"), false);
  const [shiraAlone, ...others] = await people(page);
  assert.deepEqual([others.length, shiraAlone.relations, (await db.family.findFirstOrThrow({ where: { userId: user.id } })).size], [0, [], 3], "she and the two kids are still a family");
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: /^Sam Gold/ }).waitFor();
  for (let i = 0; i < 40 && !(await db.family.findFirst({ where: { userId: user.id, size: 4 } })); i += 1) await page.waitForTimeout(250);
  const back = (await call(page, "/api/people")).body, sam = back.people.find(p => p.id === "old"), shira = back.people.find(p => p.id === "w");
  assert.deepEqual([sam.notes, sam.relations, shira.relations, shira.family === sam.family, back.families[0].size], ["Private words", [{ id: "w", kind: "spouse" }], [{ id: "old", kind: "spouse" }], true, 4]);
});

test("a brother with a wife and three kids: inviting his family isn't inviting his brother", { timeout: 120000 }, async () => {
  const { page, user } = await signedIn("Asher");
  for (const [id, name] of [["a", "Aaron Gold"], ["b", "Benny Gold"]]) await call(page, "/api/people", { action: "save", card: card(id, name) });
  await page.goto(BASE + "/people?who=a");
  await page.getByRole("button", { name: "To you Add" }).click();
  await page.getByRole("button", { name: "Brother", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Tags: Brother" }).waitFor();
  await page.getByRole("button", { name: "Add family" }).click();
  await page.getByRole("button", { name: "Add someone by name" }).click();
  await page.getByRole("button", { name: "Benny Gold" }).click();
  await page.getByRole("button", { name: "Brother", exact: true }).click();
  await page.getByText("Benny is only invited by name").waitFor();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  // Aaron is my brother and Benny is his, so Benny is mine.
  await page.getByRole("dialog").getByRole("button", { name: "Benny Gold Your brother", pressed: true }).waitFor();
  await page.getByRole("button", { name: "Yes, add" }).click();
  await page.getByRole("region", { name: "Related, invited separately" }).getByText("Benny Gold").waitFor();
  const relate = (of, id, name, kind, gender, together) => call(page, "/api/people", { action: "relate", ties: [{ of, who: { id, name }, kind, gender, together }] });
  assert.equal((await call(page, "/api/people", { action: "kids", id: "a", count: 3 })).body.families[0].size, 4);
  assert.equal((await relate("a", "s", "Sarah Gold", "spouse", "f", true)).body.families[0].size, 5);
  const { body } = await relate("a", "m", "Moshe Gold", "child", "m", true);
  assert.equal(body.families[0].size, 5, "a child with a name was one of the three");
  assert.deepEqual(body.people.find(p => p.id === "b").relations, [{ id: "a", kind: "sibling" }], "it reads right from his card too");
  assert.equal((await relate("a", "x", "Someone", "spouse", "f", true)).status, 409);
  assert.equal((await relate("nobody", "x", "Someone", "cousin", "", false)).status, 404);

  await page.goto(BASE + "/shabbos?show=meals");
  await page.getByRole("button", { name: "Add guests" }).click();
  const family = page.getByRole("button", { name: /^Aaron and Sarah Gold 3 kids/ });
  await family.click();
  await page.getByRole("button", { name: "Done, 5 guests" }).waitFor();
  await page.getByRole("button", { name: "Benny Gold", pressed: false }).waitFor();
  const coming = page.getByRole("group", { name: /^Who is coming from Aaron/ });
  for (const name of ["Sarah", "Moshe", "2 more kids"]) await coming.getByRole("button", { name }).click();
  await page.getByRole("button", { name: "Done, 1 guest" }).waitFor();
  await page.getByRole("button", { name: "Benny Gold" }).click();
  await page.getByRole("button", { name: "Done, 2 guests" }).click();
  await page.getByRole("button", { name: /^Friday night 2 guests/ }).waitFor();
  let guests = [];
  for (let i = 0; i < 40 && guests.length < 2; i += 1) { await page.waitForTimeout(250); guests = (await db.shabbosPlan.findFirst({ where: { userId: user.id } }))?.data.meals?.[0]?.guests ?? []; }
  assert.deepEqual(guests, [{ id: "a", name: "Aaron Gold" }, { id: "b", name: "Benny Gold" }], "two brothers, and nothing about family in the plan");

  // Taken off his card, they are nothing to each other on hers either.
  const after = (await relate("a", "s", "Sarah Gold", null, "", false)).body;
  assert.deepEqual([after.people.find(p => p.id === "s").relations, after.people.find(p => p.id === "s").family, after.families[0].size], [[], "", 4]);
});

test("what you write is yours alone, even from the person it's about and from whoever shares your plan", { timeout: 120000 }, async () => {
  const asher = await signedIn("Asher"), rivky = await signedIn("Rivky"), dovid = await signedIn("Dovid");
  await db.shabbosShare.create({ data: { ownerId: asher.user.id, memberId: rivky.user.id } });
  await call(asher.page, "/api/chavrusas", { action: "create", zone: "America/New_York", details: { ...details, partnerName: "Dovid" } });
  const { id } = await db.chavrusa.findFirstOrThrow({});
  await db.chavrusa.update({ where: { id }, data: { partnerId: dovid.user.id, partnerZone: "America/New_York" } });
  const him = (await people(asher.page)).find(p => p.name === "Dovid");
  assert.equal(him.joined, true);
  assert.equal((await call(asher.page, "/api/people", { action: "save", card: card(him.id, "Dovid", { notes: "Private words" }) })).status, 200);
  assert.deepEqual((await people(rivky.page)).map(p => [p.name, p.joined, !!p.shares]), [["Asher", true, true]], "whoever shares your plan is in People by themselves");
  for (const other of [rivky, dovid]) assert.equal(JSON.stringify(await people(other.page)).includes("Private words"), false);
  assert.equal((await people(dovid.page))[0].name, "Asher");
  const said = JSON.stringify(await people(asher.page));
  // The same id in someone else's hands is only ever their own card.
  await call(dovid.page, "/api/people", { action: "remove", id: him.id });
  await call(dovid.page, "/api/people", { action: "save", card: card(him.id, "Mine") });
  assert.equal((await people(asher.page)).find(p => p.id === him.id).notes, "Private words");
  assert.equal([dovid, rivky].some(other => said.includes(other.user.id)), false, "account ids stay on the server");
  assert.equal((await call(asher.page, "/api/people", { action: "save", card: { ...card("x", "X"), photo: "https://example.com/a.jpg" } })).status, 400);
  const stranger = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
  await stranger.goto(BASE + "/auth/sign-in");
  assert.equal(await stranger.evaluate(async () => (await fetch("/api/people")).status), 401);
});

test("my brother's parents are mine, and with two fathers it asks which is which", { timeout: 120000 }, async () => {
  const { page } = await signedIn("Asher");
  for (const [id, name] of [["a", "Aaron"], ["j", "Julia"], ["c", "Cyril"], ["b", "Brad"], ["e", "Ella"]]) await call(page, "/api/people", { action: "save", card: card(id, name) });
  const tie = (id, name, kind, gender, together = false, of = "a") => ({ ...(of ? { of } : {}), who: { id, name }, kind, gender, together });
  const all = [tie("a", "Aaron", "sibling", "m", false, ""), tie("j", "Julia", "parent", "f"), tie("c", "Cyril", "parent", "m"), tie("b", "Brad", "parent", "m"), tie("e", "Ella", "spouse", "f", true)];
  assert.equal((await call(page, "/api/people", { action: "relate", ties: [...all, tie("x", "Someone", "spouse", "f")] })).status, 409);
  assert.equal((await people(page)).some(p => p.relations.length || p.toYou), false, "all of it or none of it");
  assert.equal((await call(page, "/api/people", { action: "relate", ties: all })).status, 200);

  await page.goto(BASE + "/people?who=j");
  await page.getByRole("button", { name: "To you Mother?" }).waitFor();
  await page.goto(BASE + "/people?who=a");
  await page.getByRole("button", { name: /^Fill in the rest/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Julia Your mother", pressed: true }).waitFor();
  assert.equal(await sheet.getByText("Ella").count(), 0, "a brother's wife is a sister-in-law without asking");
  await sheet.getByRole("group", { name: "What is Cyril?" }).getByRole("button", { name: "Father", exact: true }).click();
  await sheet.getByRole("group", { name: "What is Brad?" }).getByRole("button", { name: "Stepfather" }).click();
  await sheet.getByRole("button", { name: "Yes, add 3" }).click();
  await sheet.waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("button", { name: /^Fill in the rest/ }).count(), 0, "nothing is left to ask");
  const found = await people(page);
  assert.deepEqual(found.map(p => [p.name, p.toYou, p.gender]), [["Aaron", "sibling", "m"], ["Brad", "stepparent", "m"], ["Cyril", "parent", "m"], ["Ella", "", "f"], ["Julia", "parent", "f"]]);
  assert.ok(found.find(p => p.name === "Ella").family, "and she still comes with Aaron");
  await page.goto(BASE + "/people?who=e");
  await page.getByRole("button", { name: "To you Sister-in-law" }).waitFor();
  const wider = page.getByRole("region", { name: "In-laws and wider family" });
  await wider.getByRole("button", { name: "Julia: Mother-in-law" }).waitFor();
  await wider.getByRole("button", { name: "Cyril: Father-in-law" }).click();
  await page.getByRole("button", { name: "Not related" }).click();
  await wider.getByRole("button", { name: "Cyril: Father-in-law" }).waitFor({ state: "detached" });
  await wider.getByRole("button", { name: "Julia: Mother-in-law" }).waitFor();
});

test("swiping someone to the left shows what to do with them", { timeout: 90000 }, async () => {
  const { page } = await signedIn("Asher");
  await call(page, "/api/people", { action: "save", card: card("a", "Avi", { phone: "555-201-3344" }) });
  await call(page, "/api/people", { action: "save", card: card("b", "Batya", { notes: "Loves herring" }) });
  await page.goto(BASE + "/people");
  const row = name => page.getByRole("listitem").filter({ hasText: name });
  const swipe = name => row(name).locator(":scope > div").evaluate(box => box.scrollTo({ left: box.scrollWidth }));
  await row("Avi").waitFor();
  assert.equal(await page.getByRole("button", { name: "Remove" }).count(), 0, "nothing in the way until then");
  await swipe("Avi");
  assert.equal(await row("Avi").getByRole("link", { name: "Call" }).getAttribute("href"), "tel:5552013344");
  await swipe("Batya");
  await row("Avi").getByRole("link", { name: "Call" }).waitFor({ state: "detached" });
  await row("Batya").getByRole("button", { name: "Shabbos" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Add", exact: true }).click();
  await page.getByText(/That makes 1 guest/).waitFor();
  await page.goto(BASE + "/people");
  await row("Batya").waitFor();
  await swipe("Batya");
  await row("Batya").getByRole("button", { name: "Remove" }).click();
  await row("Batya").waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Undo" }).click();
  await row("Batya").waitFor();
  assert.equal((await people(page)).find(p => p.name === "Batya").notes, "Loves herring");
});

test("whoever shares the plan sees what a guest can't eat, and nothing else, and only for guests", { timeout: 90000 }, async () => {
  const asher = await signedIn("Asher"), mali = await signedIn("Mali");
  await db.shabbosShare.create({ data: { ownerId: asher.user.id, memberId: mali.user.id } });
  await call(asher.page, "/api/people", { action: "save", card: card("s", "Sam Gold", { allergies: "Sesame", notes: "Private words", phone: "5550001", tags: ["Vegetarian", "Neighbor"] }) });
  await call(asher.page, "/api/people", { action: "save", card: card("z", "Zev", { allergies: "Milk" }) });
  assert.equal(JSON.stringify(await people(mali.page)).includes("Sesame"), false, "not a guest yet");
  await db.shabbosPlan.create({ data: { userId: asher.user.id, endsOn: "2026-12-05", data: { meals: [{ id: "night-0", guests: [{ id: "s", name: "Sam Gold" }], dishes: [] }], shopping: [] } } });
  const hers = await people(mali.page), sam = hers.find(p => p.name === "Sam Gold"), said = JSON.stringify(hers);
  assert.deepEqual([sam.allergies, sam.told], ["", [{ by: "Asher", allergies: "Sesame", diet: ["Vegetarian"] }]]);
  assert.deepEqual(["Private words", "5550001", "Neighbor", "Milk", "Zev"].filter(w => said.includes(w)), []);
  await db.shabbosShare.deleteMany({});
  assert.equal(JSON.stringify(await people(mali.page)).includes("Sesame"), false, "it stops when sharing does");
});

test("he joins from my invite, finds his family there, and neither of us sees anything else", { timeout: 180000 }, async () => {
  const asher = await signedIn("Asher"), aaron = await signedIn("Aaron"), nosy = await signedIn("Nosy");
  const tie = (id, name, kind, gender, together = false, of = "a") => ({ ...(of ? { of } : {}), who: { id, name }, kind, gender, together });
  await call(asher.page, "/api/people", { action: "save", card: card("a", "Aaron Gold", { notes: "Private words", phone: "5550001" }) });
  await call(asher.page, "/api/people", { action: "save", card: card("j", "Julia Stein", { phone: "5550002", allergies: "Milk" }) });
  await call(asher.page, "/api/people", { action: "relate", ties: [tie("a", "Aaron Gold", "sibling", "m", false, ""), tie("e", "Ella Gold", "spouse", "f", true), tie("j", "Julia Stein", "parent", "f"), tie("c", "Carl Gold", "parent", "m")] });
  await call(asher.page, "/api/people", { action: "kids", id: "a", count: 3 });

  await asher.page.goto(BASE + "/people?who=a");
  await asher.page.getByRole("button", { name: "Invite to Beseder" }).click();
  await asher.page.getByRole("button", { name: /^Carl Gold/, pressed: true }).click();
  await asher.page.getByRole("button", { name: "Make the invite" }).click();
  const link = await asher.page.getByText(/people.join#/).textContent(), token = link.split("#")[1];
  assert.equal(JSON.stringify(await db.personInvite.findMany({})).includes(token), false, "only a scrambled copy is kept");
  assert.equal((await call(asher.page, "/api/people", { action: "join", token })).status, 409, "not by the one who sent it");
  assert.deepEqual((await call(nosy.page, "/api/people", { action: "peek", token })).body, { from: "Asher", yours: false }, "a look says nothing about anyone's family");

  const page = aaron.page;
  await page.goto(BASE + "/people/join#" + token);
  await page.getByRole("heading", { name: "Connect with Asher" }).waitFor();
  await page.getByRole("button", { name: "Join" }).click();
  await page.getByRole("heading", { name: "Want help filling in your family?" }).waitFor();
  assert.equal(await page.getByText("Ella Gold").count(), 0, "it asks before it shows anyone");
  assert.equal((await call(nosy.page, "/api/people", { action: "join", token })).status, 404, "the link works once");
  await page.getByRole("button", { name: "Show me" }).click();
  assert.equal(await page.getByText("Carl Gold").count(), 0, "the one Asher left out");
  await page.getByRole("button", { name: "Julia Stein: Mother" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name: "Stepmother" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Yes, keep them all" }).click();
  await page.getByRole("heading", { name: "Is this your family?" }).waitFor({ state: "detached" });
  await page.getByRole("button", { name: /^Ella Gold/ }).waitFor();

  const his = (await call(page, "/api/people")).body;
  assert.deepEqual(his.people.map(p => [p.name, p.toYou, p.connected]), [["Asher", "sibling", true], ["Ella Gold", "spouse", false], ["Julia Stein", "stepparent", false]]);
  assert.deepEqual([his.families.map(f => f.size), his.offer], [[4], undefined]);
  for (const word of ["Private words", "5550001", "5550002", "Milk", "Carl", asher.user.id]) assert.equal(JSON.stringify(his).includes(word), false, word);
  const mine = await people(asher.page), him = mine.find(p => p.id === "a");
  assert.deepEqual([mine.filter(p => p.name.startsWith("Aaron")).length, him.connected, him.notes, him.shares], [1, true, "Private words", ""], "one card, with what I wrote");
  assert.equal(mine.find(p => p.id === "j").toYou, "", "what he fixed is his");
  assert.equal(JSON.stringify(mine).includes(aaron.user.id), false);

  await page.goto(BASE + "/people");
  await page.getByRole("button", { name: /^Asher/ }).first().click();
  await page.getByRole("button", { name: "Connected", exact: true }).click();
  await page.getByRole("button", { name: "Disconnect" }).click();
  await page.getByRole("button", { name: "Invite to Beseder" }).waitFor();
  assert.deepEqual([await db.connection.count(), (await people(asher.page)).find(p => p.id === "a").connected], [0, false]);
});

test("someone who already has a family down keeps it, and a cancelled invite is gone", { timeout: 90000 }, async () => {
  const asher = await signedIn("Asher"), aaron = await signedIn("Aaron");
  const tie = (id, name, kind, gender, together, of) => ({ ...(of ? { of } : {}), who: { id, name }, kind, gender, together });
  await call(asher.page, "/api/people", { action: "save", card: card("a", "Aaron") });
  await call(asher.page, "/api/people", { action: "relate", ties: [tie("e", "Ella", "spouse", "f", true, "a"), tie("j", "Julia", "parent", "f", false, "a")] });
  await call(aaron.page, "/api/people", { action: "save", card: card("mine", "Ella", { notes: "My own words" }) });
  await call(aaron.page, "/api/people", { action: "relate", ties: [tie("mine", "Ella", "spouse", "f", false)] });
  const invite = async () => (await call(asher.page, "/api/people", { action: "invite", id: "a", give: ["e", "j"], kids: false })).body.token;
  const old = await invite();
  await call(asher.page, "/api/people", { action: "uninvite", id: "a" });
  assert.equal((await call(aaron.page, "/api/people", { action: "join", token: old })).status, 404);
  const { offer } = (await call(aaron.page, "/api/people", { action: "join", token: await invite() })).body;
  assert.equal((await call(asher.page, "/api/people", { action: "answer", id: offer.id, keep: [], kids: false })).status, 200);
  assert.equal(await db.personInvite.count(), 1, "only he can answer it");
  await call(aaron.page, "/api/people", { action: "answer", id: offer.id, keep: offer.people.map((o, at) => ({ at, kind: o.kind, gender: o.gender })), kids: false });
  const his = await people(aaron.page);
  assert.deepEqual(his.map(p => [p.name, p.toYou, p.notes]), [["Asher", "", ""], ["Ella", "spouse", "My own words"], ["Julia", "parent", ""]], "one Ella, with his words");
});

test("a wife who already shares the plan gets the whole family, with blank cards to fill in herself", { timeout: 120000 }, async () => {
  const asher = await signedIn("Asher"), mali = await signedIn("Mali");
  await db.shabbosShare.create({ data: { ownerId: asher.user.id, memberId: mali.user.id } });
  const wife = (await people(asher.page))[0].id, tie = (of, id, name, kind, gender, together = false) => ({ ...(of ? { of } : {}), who: { id, name }, kind, gender, together });
  await call(asher.page, "/api/people", { action: "relate", ties: [tie("", wife, "Mali", "spouse", "f"), tie(wife, "d", "Tatty Klein", "parent", "m"), tie(wife, "s", "Shana Abrams", "sibling", "f"), tie("s", "d", "Tatty Klein", "parent", "m"), tie("s", "h", "Shmuli Abrams", "spouse", "m", true), tie("", "a", "Aaron Sebban", "sibling", "m")] });
  await call(asher.page, "/api/people", { action: "kids", id: "s", count: 2 });
  await call(asher.page, "/api/people", { action: "save", card: card("d", "Tatty Klein", { phone: "5550009", notes: "Private words" }) });
  await asher.page.goto(BASE + "/people?who=" + wife);
  await asher.page.getByRole("button", { name: "On Beseder with you" }).click();
  await asher.page.getByRole("button", { name: "Offer it" }).click();
  await asher.page.getByRole("heading", { name: "Mali is on Beseder" }).waitFor({ state: "detached" });

  await mali.page.goto(BASE + "/people");
  await mali.page.getByRole("button", { name: "Show me" }).click();
  await mali.page.getByRole("button", { name: "Asher: Husband" }).waitFor();
  await mali.page.getByRole("button", { name: "Shmuli Abrams: Brother-in-law" }).waitFor();
  await mali.page.getByRole("button", { name: "Yes, keep them all" }).click();
  await mali.page.getByRole("heading", { name: "Is this your family?" }).waitFor({ state: "detached" });
  const { people: hers, families } = (await call(mali.page, "/api/people")).body, by = name => hers.find(p => p.name === name);
  assert.deepEqual(hers.map(p => [p.name, p.toYou, p.kinToYou]), [["Aaron Sebban", "", "siblinginlaw"], ["Asher", "spouse", ""], ["Shana Abrams", "sibling", ""], ["Shmuli Abrams", "", "siblinginlaw"], ["Tatty Klein", "parent", ""]]);
  assert.deepEqual([by("Shana Abrams").relations.length, by("Shana Abrams").family === by("Shmuli Abrams").family, families.map(f => f.size)], [2, true, [4]], "her sister's card knows her husband, her father and two kids");
  assert.deepEqual([by("Tatty Klein").phone, by("Tatty Klein").notes, JSON.stringify(hers).includes("5550009")], ["", "", false]);
  await call(mali.page, "/api/people", { action: "save", card: { ...card(by("Tatty Klein").id, "Tatty Klein"), notes: "Her own words" } });
  assert.equal(JSON.stringify(await people(asher.page)).includes("Her own words"), false);
});
