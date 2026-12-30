import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allTags, blank, cardSchema, comingText, directory, find, givenTags, invite, named, rowTag, savedSchema, shownTags, tagSchema, tagsOf, whichOne, unnamed, type Person, type Saved } from "../src/features/people/lib/person";
import { GIVEN_TAGS, isGiven, QUICK_TAGS, spelled, TAG_IDEAS, tagGroups } from "../src/features/people/lib/tags";
import { headcount, mealsFor, planSchema } from "../src/features/shabbos/lib/plan";
import { COURSES } from "../src/features/cookbook/lib/recipe";

const today = "2026-12-30";
const saved = (id: string, name: string, more: Partial<Saved> = {}): Saved => savedSchema.parse({ ...blank(id, name), ...more });
const learning = (id: string, name: string, account: string | null = null, finished = false) => ({ id, name, account, finished, subject: "Makkos", avatar: null });
const plan = (endsOn: string, ...guests: [string, string][]) => ({ endsOn, guests: guests.map(([id, name]) => ({ id, name })) });
const list = (pieces: Partial<Parameters<typeof directory>[0]>) => directory({ cards: [], learning: [], plans: [], today, ...pieces });
const names = (people: Person[]) => people.map(p => p.name);

test("what is written about someone cannot enter a shared plan, only their name and how many come", () => {
  const card = cardSchema.parse({ ...blank("guest1", "Rivky"), phone: "555", notes: "Private", allergies: "Peanuts", visited: "2026-12-05", status: "Married", relationships: "Cousin", tags: ["Neighbor"] });
  const shared = planSchema.parse({ meals: [{ id: "night-0", guests: [{ ...card, others: 3 }], dishes: [] }], shopping: [] });
  assert.deepEqual(shared.meals[0]?.guests, [{ id: card.id, name: card.name, others: 3 }]);
  assert.equal(headcount(shared.meals[0]!.guests), 4);
  assert.equal(cardSchema.safeParse({ ...card, visited: "2026-02-31" }).success, false);
  assert.equal(cardSchema.safeParse({ ...card, photo: "https://example.com/tracker" }).success, false);
});

test("guest details saved before People still open", () => {
  const { tags: _tags, ...old } = blank("g", "Rivky");
  assert.deepEqual(savedSchema.parse(old), { ...old, tags: [], family: "", chavrusas: [], also: [], removed: "" });
});

test("chavrusas and guests are in People without being added", () => {
  const people = list({ learning: [learning("c1", "John Doe")], plans: [plan("2026-12-26", ["g1", "Rivky"]), plan("2027-01-02", ["g1", "Rivky"], ["c1", "John Doe"])] });
  assert.deepEqual(names(people), ["John Doe", "Rivky"]);
  assert.deepEqual(people.map(givenTags), [["Chavrusa", "Shabbos guest"], ["Shabbos guest"]]);
  assert.deepEqual(people.map(p => [p.last, p.coming]), [["", "2027-01-02"], ["2026-12-26", "2027-01-02"]]);
});

test("coming three times makes a super guest, and two meals of one Shabbos are one time", () => {
  const often = [plan("2026-12-26", ["g", "Sam"], ["g", "Sam"]), plan("2026-12-19", ["g", "Sam"])];
  assert.deepEqual(rowTag(list({ plans: often })[0]!), undefined, "coming twice says nothing in the list");
  const [sam] = list({ plans: [...often, plan("2026-12-12", ["g", "Sam"]), plan("2027-01-02", ["g", "Sam"])] });
  assert.deepEqual([sam!.times, rowTag(sam!), shownTags(sam!), givenTags(sam!)], [3, "Super guest", ["Super guest"], ["Super guest", "Shabbos guest"]]);
});

test("only people who share a name have a line under it", () => {
  const people = list({ cards: [saved("a", "Dovid", { tags: ["Neighbor"] }), saved("b", "Sam", { tags: ["Friend"] })], learning: [learning("c1", "Dovid")] });
  assert.deepEqual(people.map(p => whichOne(p, people)).sort(), ["", "Learning Makkos", "Neighbor"]);
});

test("every tag to choose from is there once, isn't one the app gives, and has its own icon", () => {
  const ideas = TAG_IDEAS.flatMap(g => g.tags) as string[], icons = readFileSync("src/features/people/components/tag-icon.tsx", "utf8");
  assert.equal(new Set(ideas.map(t => t.toLowerCase())).size, ideas.length);
  assert.deepEqual(ideas.filter(isGiven), []);
  for (const t of [...ideas, ...GIVEN_TAGS]) { assert.ok(icons.includes(`${/^[A-Z][a-z]+$/.test(t) ? t : `"${t}"`}: `), `${t} has no icon`); assert.equal(tagSchema.safeParse(t).success, true); }
  assert.deepEqual(QUICK_TAGS.filter(t => !ideas.includes(t)), []);
});

test("their own tags come first, and typing finds a tag or its group", () => {
  assert.deepEqual(tagGroups(["Poker", "Friend", "Chavrusa"], "")[0], { group: "Yours", tags: ["Poker"] });
  assert.deepEqual(tagGroups([], "neigh"), [{ group: "Friends", tags: ["Neighbor"] }]);
  assert.equal(tagGroups([], "family")[0]!.tags.length, 6);
  assert.deepEqual([spelled(" neighbor", []), spelled("poker", ["Poker"]), spelled("Chess ", [])], ["Neighbor", "Poker", "Chess"]);
});

test("a name typed again on another meal is the same guest, and stays so after a new name", () => {
  const plans = [plan("2026-12-26", ["g2", "rivky "]), plan("2026-12-19", ["g1", "Rivky"])];
  const [only, ...rest] = list({ plans });
  assert.deepEqual([only!.last, rest.length], ["2026-12-26", 0]);
  const renamed = saved(only!.id, "Rivky Cohen", { also: only!.also });
  assert.deepEqual(names(list({ cards: [renamed], plans })), ["Rivky Cohen"]);
});

test("two people can share a name: a chavrusa is never put on someone's card because of it", () => {
  const people = list({ cards: [saved("a", "Dovid")], learning: [learning("c1", "Dovid")] });
  assert.equal(people.length, 2);
  assert.equal(list({ cards: [saved("a", "Dovid")], learning: [learning("c1", "Dovid")], plans: [plan("2026-12-26", ["g", "Dovid"])] }).length, 3, "and a guest who could be either is kept apart");
  assert.equal(named(people, "Dovid"), undefined, "typing it doesn't guess either");
});

test("everything learned with the same person is on one card", () => {
  const people = list({ cards: [saved("a", "John", { chavrusas: ["c2"] })], learning: [learning("c1", "John Doe", "account"), learning("c2", "John Doe", "account", true)] });
  assert.deepEqual(names(people), ["John"]);
  assert.deepEqual([people[0]!.learning.length, people[0]!.joined, givenTags(people[0]!)], [2, true, ["Chavrusa"]]);
  assert.equal(JSON.stringify(people).includes("account"), false, "whose account it is stays on the server");
});

test("whoever shares your plan is in People, on the card they already have", () => {
  const wife = { id: "with-1", account: "w", name: "Rivky", avatar: null };
  const [alone] = list({ sharing: [wife] });
  assert.deepEqual([alone!.name, alone!.joined, givenTags(alone!)], ["Rivky", true, ["Shares your plan"]]);
  assert.deepEqual(names(list({ sharing: [wife], cards: [saved("r", "Rivky Cohen", { chavrusas: ["with-1"] })], learning: [learning("c1", "Rivky", "w")] })), ["Rivky Cohen"]);
  assert.equal(list({ sharing: [wife], learning: [learning("c1", "Rivky", "w")] }).length, 1, "a chavrusa with the same account is the same person");
});

test("someone removed doesn't come back from an old meal, only from a new one", () => {
  const cards = [saved("g1", "Rivky", { removed: "2026-12-26" })], old = plan("2026-12-26", ["g1", "Rivky"]);
  assert.deepEqual(list({ cards, plans: [old] }), []);
  assert.deepEqual(names(list({ cards, plans: [old, plan("2027-01-02", ["g9", "Rivky"])] })), ["Rivky"]);
});

test("tags are counted, the app's own first, and searching looks everywhere", () => {
  const people = list({ cards: [saved("a", "Sam", { tags: ["Neighbor"], notes: "Likes herring", family: "f" }), saved("b", "Avi", { tags: ["Friend"], visited: "2026-12-01" })] });
  assert.deepEqual(allTags(people).map(t => t.tag), ["Shabbos guest", "Friend", "Neighbor"]);
  assert.deepEqual(tagsOf(people[0]!), ["Shabbos guest", "Friend"]);
  const families = [{ id: "f", name: "Gold family", size: 4 }];
  assert.deepEqual(["herring", "gold", "neigh sam", "nobody"].map(w => names(find(people, families, w))), [["Sam"], ["Sam"], ["Sam"], []]);
});

test("a family of five is five, and a new card takes a place already counted", () => {
  const family = { id: "f", name: "Doe family", size: 5 };
  assert.deepEqual([unnamed(family, 1), unnamed(family, 2), unnamed(family, 6)], [4, 3, 0]);
  const [jane, john] = list({ cards: [saved("j", "John", { family: "f" }), saved("w", "Jane", { family: "f" })] });
  const guests = invite([{ id: "x", name: "Sam" }], [john!, jane!], unnamed(family, 2));
  assert.deepEqual([guests.length, headcount(guests)], [3, 6]);
  assert.equal(headcount(invite(guests, [john!, jane!], 3)), 6, "adding them again changes nothing");
});

test("a later Shabbos says which", () => {
  assert.deepEqual([comingText("2027-01-02", "2027-01-02"), comingText("2027-01-09", "2027-01-02"), comingText("2027-04-22", "2027-04-22")], ["this Shabbos", "Shabbos, Jan 9", "this Yom Tov"]);
});

test("all Shabbos and fast-day menu courses are cookbook categories", () => {
  const day = new Date(2026, 11, 5);
  for (const fast of [true, false]) for (const meal of mealsFor(day, day, fast)) {
    for (const course of meal.courses) assert.ok(COURSES.some(c => c === course), course);
  }
});
