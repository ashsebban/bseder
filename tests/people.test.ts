import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allergiesOf, allTags, blank, cardSchema, comingText, directory, find, givenTags, groupsOf, isHost, named, partyOf, rowTag, savedSchema, setParty, splitHome, tagsOf, toTell, visitNote, yourWord, whichOne, unnamed, type Person, type Saved } from "../src/features/people/lib/person";
import { backOf, choices, householdName, isRelative, isTogether, kindSchema, wordFor, type Gender, type Kind } from "../src/features/people/lib/relations";
import { guesses, guessesFor, kindTo, YOU } from "../src/features/people/lib/guesses";
import { checked, kidsWith, offerFor, offerSchema } from "../src/features/people/lib/offer";
import { inviteLink } from "../src/features/people/lib/invite";
import { GIVEN_TAGS, isGiven, ownTags, spelled, TAG_IDEAS } from "../src/features/people/lib/tags";
import { addPlan, changedIds, mergePlans } from "../src/features/shabbos/lib/merge-plan";
import { headcount, mealsFor, planSchema, theirs } from "../src/features/shabbos/lib/plan";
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
  assert.deepEqual(savedSchema.parse(old), { ...old, tags: [], family: "", relations: [], toYou: "", gender: "", apart: [], chavrusas: [], also: [], removed: "" });
});

test("chavrusas and guests are in People without being added", () => {
  const people = list({ learning: [learning("c1", "John Doe")], plans: [plan("2026-12-26", ["g1", "Rivky"]), plan("2027-01-02", ["g1", "Rivky"], ["c1", "John Doe"])] });
  assert.deepEqual(names(people), ["John Doe", "Rivky"]);
  assert.deepEqual(people.map(givenTags), [["Chavrusa", "Guest"], ["Guest"]]);
  assert.deepEqual(people.map(p => [p.last, p.coming]), [["", "2027-01-02"], ["2026-12-26", "2027-01-02"]]);
});

test("coming three times makes a super guest, and two meals of one Shabbos are one time", () => {
  const often = [plan("2026-12-26", ["g", "Sam"], ["g", "Sam"]), plan("2026-12-19", ["g", "Sam"])];
  assert.equal(rowTag(list({ plans: often })[0]!), "Guest");
  const [sam] = list({ plans: [...often, plan("2026-12-12", ["g", "Sam"]), plan("2027-01-02", ["g", "Sam"])] });
  assert.deepEqual([sam!.times, givenTags(sam!)], [3, ["Super guest"]]);
});

test("eating at theirs makes a host, three times a super host, and someone can be both", () => {
  const at = (endsOn: string) => ({ endsOn, guests: [], hosts: [{ id: "h", name: "Gold" }, { id: "h", name: "Gold" }] });
  const [once] = list({ plans: [at("2027-01-02")] });
  assert.deepEqual([once!.going, once!.coming, givenTags(once!)], ["2027-01-02", "", ["Host"]]);
  const [often] = list({ plans: [at("2026-12-26"), at("2026-12-19"), at("2026-12-12"), plan("2026-12-05", ["g", "Gold"])] });
  assert.deepEqual([often!.hosted, often!.lastHosted, tagsOf(often!), rowTag(often!)], [3, "2026-12-26", ["Super host", "Guest"], "Super host"]);
});

test("a Rav who hosts can be tagged so before any meal, and Super host goes over Host", () => {
  const [rav] = list({ cards: [saved("r", "Rabbi Katz", { tags: ["Host", "Rav"] })] });
  assert.deepEqual([tagsOf(rav!), rowTag(rav!), isHost(rav!)], [["Rav", "Host"], "Rav", true]);
  assert.deepEqual(tagsOf({ ...rav!, hosted: 3, lastHosted: "2026-12-19" }), ["Rav", "Super host"]);
  assert.equal(isHost({ ...rav!, last: "2026-12-19" }), false, "someone who comes and hosts starts as coming");
});

test("where a meal is survives two people changing the plan at once", () => {
  const meal = (more: object) => planSchema.parse({ meals: [{ id: "night-0", guests: [], dishes: [], ...more }], shopping: [] });
  const host = { id: "h", name: "Gold" }, wine = { id: "d", text: "Wine", done: false }, home = meal({}), out = meal({ host });
  assert.deepEqual(mergePlans(home, out, meal({ dishes: [wine] })).meals[0], { id: "night-0", host, guests: [], dishes: [wine] });
  assert.deepEqual(mergePlans(home, meal({ dishes: [wine] }), out).meals[0]!.host, host, "the other one chose it");
  assert.equal(mergePlans(out, home, out).meals[0]!.host, undefined, "at home after all");
  assert.equal(addPlan(meal({ guests: [{ id: "g", name: "Sam" }] }), out).meals[0]!.host, undefined, "a family with guests stays home");
  assert.deepEqual(changedIds(home, out), ["h"]);
  assert.deepEqual([theirs("Sam Gold"), theirs("Moss")], ["Sam Gold’s", "Moss’"]);
});

test("only people who share a name have a line under it", () => {
  const people = list({ cards: [saved("a", "Dovid", { tags: ["Neighbor"] }), saved("b", "Sam", { tags: ["Friend"] })], learning: [learning("c1", "Dovid")] });
  assert.deepEqual(people.map(p => whichOne(p, people)).sort(), ["", "Learning Makkos", "Neighbor"]);
});

test("there are few tags, none is one the app gives, and each has its own icon", () => {
  const ideas = TAG_IDEAS.flatMap(g => g.tags) as string[], icons = readFileSync("src/features/people/components/tag-icon.tsx", "utf8");
  assert.ok(ideas.length <= 12, "anything else, people type themselves");
  assert.deepEqual(ideas.filter(isGiven), []);
  for (const t of [...ideas, ...GIVEN_TAGS]) assert.ok(icons.includes(`${/^[A-Z][a-z]+$/.test(t) ? t : `"${t}"`}: `), `${t} has no icon`);
  assert.deepEqual(ownTags(["Poker", "Friend", "Chavrusa", "Poker"]), ["Poker"]);
  assert.deepEqual([spelled(" neighbor", []), spelled("poker", ["Poker"]), spelled("Chess ", [])], ["Neighbor", "Poker", "Chess"]);
});

test("what a host has to know is there for a meal, and not beside the name in People", () => {
  const [sam] = list({ cards: [saved("a", "Sam", { tags: ["Vegetarian", "Neighbor"], allergies: "Nuts" })] });
  assert.deepEqual([rowTag(sam!), visitNote(sam!)], ["Neighbor", "Allergies: Nuts, Vegetarian"]);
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
  assert.deepEqual(allTags(people).map(t => t.tag), ["Guest", "Friend", "Neighbor"]);
  assert.deepEqual(tagsOf(people[0]!), ["Friend", "Guest"], "how you know them says more than one visit");
  assert.deepEqual(["herring", "neigh sam", "nobody"].map(w => names(find(people, w))), [["Sam"], ["Sam"], []]);
});

test("inviting a family brings who lives with them, and never a brother", () => {
  const family = { id: "f", name: "Asher Gold", size: 5 };
  assert.deepEqual([unnamed(family, 1), unnamed(family, 2), unnamed(family, 6)], [4, 3, 0]);
  const cards = [saved("a", "Asher Gold", { family: "f", gender: "m", relations: [{ id: "s", kind: "spouse" }, { id: "b", kind: "sibling" }, { id: "gone", kind: "cousin" }] }),
    saved("s", "Sarah Gold", { family: "f", gender: "f", relations: [{ id: "a", kind: "spouse" }] }), saved("b", "Aaron Gold", { gender: "m", relations: [{ id: "a", kind: "sibling" }] })];
  const people = list({ cards }), home = people.filter(p => p.family), asher = people.find(p => p.id === "a")!;
  assert.deepEqual(asher.relations.map(r => r.id), ["s", "b"], "someone who isn't here any more isn't a relative");
  assert.deepEqual(names(splitHome([...home, { ...home[0]!, id: "m", name: "Moshe", relations: [{ id: "a", kind: "parent" }] }]).adults), ["Asher Gold", "Sarah Gold"]);
  const sam = { id: "x", name: "Sam" }, all = setParty([sam], home, new Set(["a", "s"]), 3);
  assert.deepEqual([names(home), all.length, headcount(all), all.some(g => g.id === "b")], [["Asher Gold", "Sarah Gold"], 3, 6, false]);
  assert.deepEqual(setParty(all, home, new Set(["a", "s"]), 3), all, "adding them again changes nothing");
  assert.deepEqual([[...partyOf(all, home).chosen].sort(), partyOf(all, home).kids], [["a", "s"], 3]);
  const onlyHim = setParty(all, home, new Set(["a"]), 0);
  assert.deepEqual(onlyHim, [sam, { id: "a", name: "Asher Gold" }], "just him, in the same place on the list");
  assert.deepEqual(setParty(all, home, new Set(), 0), [sam]);
  assert.equal(headcount(setParty([{ id: "b", name: "Aaron", others: 2 }], [people.find(p => p.id === "b")!], new Set(["b"]), null)), 3, "how many come with him is left alone");
});

test("a relation reads right from both sides", () => {
  assert.deepEqual([backOf("child"), backOf("sibling"), backOf("uncle"), backOf("grandchild")], ["parent", "sibling", "nephew", "grandparent"]);
  for (const kind of kindSchema.options) assert.equal(backOf(backOf(kind)), kind);
  assert.deepEqual([wordFor("sibling", "m"), wordFor("sibling", "f"), wordFor("sibling", "")], ["Brother", "Sister", "Sibling"]);
  assert.deepEqual((["spouse", "child", "sibling", "parent"] as Kind[]).map(isTogether), [true, true, false, false]);
  const words = (of: Parameters<typeof choices>[0]) => choices(of).first.map(c => c.word);
  assert.deepEqual(words({ gender: "", other: "m" }), ["Wife", "Son", "Daughter", "Father", "Mother", "Brother", "Sister"]);
  assert.deepEqual(words({ gender: "m", other: "f", isMarried: true }), ["Son", "Father", "Brother"], "nobody is offered a second husband");
});

test("a household is called what people call it", () => {
  assert.deepEqual([householdName(["Asher Gold", "Sarah Gold"], 0), householdName(["Asher Gold", "Sarah Stein"], 0), householdName(["Asher Gold"], 3), householdName(["Asher Gold"], 1)],
    ["Asher and Sarah Gold", "Asher Gold and Sarah Stein", "Asher Gold and 3 kids", "Asher Gold and 1 kid"]);
});

test("my brother is tagged Brother, and is found under Family", () => {
  const [aaron] = list({ cards: [saved("b", "Aaron", { toYou: "sibling", gender: "m", tags: ["Family", "Neighbor"] })] });
  assert.deepEqual([rowTag(aaron!), tagsOf(aaron!), groupsOf(aaron!), isRelative("Brother"), isRelative("Friend")], ["Brother", ["Brother", "Neighbor"], ["Family", "Neighbor"], true, false]);
});

/** People from who is what to whom: [of, who, kind], with "" for you. */
function family(genders: Record<string, Gender>, ...ties: [string, string, Kind][]) {
  const cards = Object.entries(genders).map(([id, gender]) => saved(id, id, { gender, toYou: ties.find(t => !t[0] && t[1] === id)?.[2] ?? "",
    relations: ties.flatMap(([of, who, kind]) => of === id ? [{ id: who, kind }] : of && who === id ? [{ id: of, kind: backOf(kind) }] : []) }));
  return list({ cards });
}
const said = (people: Person[], ids?: string[]) => (ids ? guessesFor(people, ids) : guesses(people)).map(g => `${g.who} is ${g.of || "my"} ${g.kind}${g.or ? ` or ${g.or}` : ""}`).sort();

/** Everything on someone's card that follows by itself. "" is what everyone is to you. */
const kin = (people: Person[], id: string) => (id ? people.find(p => p.id === id)!.kin.map(r => `${r.id} ${r.kind}`) : people.flatMap(p => p.kinToYou ? [`${p.id} ${p.kinToYou}`] : [])).sort();

test("my brother's mother is suggested as my mother, and his wife simply is my sister-in-law", () => {
  assert.deepEqual(said(family({ Aaron: "m", Julia: "f", Ella: "f" }, ["", "Aaron", "sibling"], ["Aaron", "Julia", "parent"], ["Aaron", "Ella", "spouse"])), ["Julia is my parent"]);
});

test("in-laws follow by themselves, on everyone's card", () => {
  const mine = family({ Aaron: "m", Ella: "f", Julia: "f", Mali: "f" }, ["", "Aaron", "sibling"], ["Aaron", "Ella", "spouse"], ["Aaron", "Julia", "parent"], ["", "Julia", "parent"], ["", "Mali", "spouse"]);
  assert.deepEqual(kin(mine, ""), ["Ella siblinginlaw"]);
  assert.deepEqual(kin(mine, "Ella"), ["Julia parentinlaw", "Mali siblinginlaw"]);
  assert.deepEqual(kin(mine, "Julia"), ["Ella childinlaw", "Mali childinlaw"]);
  assert.deepEqual(kin(mine, "Mali"), ["Aaron siblinginlaw", "Ella siblinginlaw", "Julia parentinlaw"]);
  assert.deepEqual(tagsOf(mine.find(p => p.id === "Ella")!), ["Sister-in-law"]);
  // My wife's sister's husband: her brothers are his too, once they are known to be her sister's.
  const hers = family({ Mali: "f", Shana: "f", Shmuli: "m", Dovi: "m" }, ["", "Mali", "spouse"], ["Mali", "Shana", "sibling"], ["Mali", "Dovi", "sibling"], ["Shana", "Shmuli", "spouse"]);
  assert.deepEqual([kin(hers, ""), kin(hers, "Shmuli")], [["Dovi siblinginlaw", "Shana siblinginlaw", "Shmuli siblinginlaw"], ["Mali siblinginlaw"]]);
  assert.deepEqual(said(hers, ["Shmuli"]), ["Dovi is Shana sibling"], "and that is asked on his card as well");
  const known = family({ Mali: "f", Shana: "f", Shmuli: "m", Dovi: "m" }, ["", "Mali", "spouse"], ["Mali", "Shana", "sibling"], ["Mali", "Dovi", "sibling"], ["Shana", "Dovi", "sibling"], ["Shana", "Shmuli", "spouse"]);
  assert.deepEqual([kin(known, "Shmuli"), said(known)], [["Dovi siblinginlaw", "Mali siblinginlaw"], []]);
});

test("the wider family follows too, reads right from both cards, and what is written down comes first", () => {
  const people = family({ Zaidy: "m", Dad: "m", Uncle: "m", Aunt: "f", Cousin: "m", Me: "m" }, ["Me", "Dad", "parent"], ["Dad", "Zaidy", "parent"], ["Dad", "Uncle", "sibling"], ["Uncle", "Aunt", "spouse"], ["Uncle", "Cousin", "child"]);
  assert.deepEqual(kin(people, "Me"), ["Aunt uncle", "Cousin cousin", "Uncle uncle", "Zaidy grandparent"]);
  for (const p of people) for (const r of p.kin) assert.equal(people.find(o => o.id === r.id)!.kin.find(b => b.id === p.id)?.kind, backOf(r.kind), `${p.id} and ${r.id}`);
  const said = family({ Aaron: "m", Ella: "f", Bat: "f" }, ["", "Aaron", "sibling"], ["Aaron", "Ella", "spouse"], ["", "Ella", "cousin"], ["Aaron", "Bat", "sibling"], ["Bat", "Ella", "inlaw"]);
  assert.equal(yourWord(said.find(p => p.id === "Ella")!), "Cousin");
  assert.equal(kindTo(said.find(p => p.id === "Bat")!, "Ella"), "siblinginlaw", "the exact word over plain In-law");
  const cards = [saved("a", "Aaron", { toYou: "sibling", relations: [{ id: "e", kind: "spouse" }] }), saved("e", "Ella", { apart: ["you"], relations: [{ id: "a", kind: "spouse" }] })];
  assert.equal(list({ cards }).find(p => p.id === "e")!.kinToYou, "", "unless they said not");
});

test("with two fathers nothing is guessed: it asks, and once one is known the other is a stepfather", () => {
  const known: [string, string, Kind][] = [["", "Aaron", "sibling"], ["Aaron", "Cyril", "parent"], ["Aaron", "Brad", "parent"]], who = { Aaron: "m", Cyril: "m", Brad: "m" } as const;
  assert.deepEqual(said(family(who, ...known)), ["Brad is my parent or stepparent", "Cyril is my parent or stepparent"]);
  assert.deepEqual(said(family(who, ...known, ["", "Cyril", "parent"])), ["Brad is my stepparent"]);
});

test("a second husband is a stepfather, and grandparents don't make anyone one", () => {
  assert.deepEqual(said(family({ Julia: "f", Cyril: "m", Brad: "m" }, ["", "Julia", "parent"], ["", "Cyril", "parent"], ["Julia", "Brad", "spouse"])), ["Brad is my stepparent"]);
  assert.ok(said(family({ Dad: "m", Mom: "f", Bubby: "f" }, ["", "Dad", "parent"], ["Dad", "Bubby", "parent"], ["Dad", "Mom", "spouse"])).includes("Mom is my parent"));
});

test("between others only close family is suggested, once, from the side of whose card it is", () => {
  const people = family({ Aaron: "m", Ella: "f", Moshe: "m", Zev: "m", Benny: "m" }, ["Aaron", "Ella", "spouse"], ["Aaron", "Moshe", "child"], ["Aaron", "Benny", "sibling"], ["Moshe", "Zev", "sibling"]);
  assert.deepEqual(said(people), ["Moshe is Ella child", "Zev is Aaron child"]);
  assert.deepEqual(said(people, ["Moshe"]), ["Ella is Moshe parent", "Zev is Aaron child"]);
});

test("a suggestion turned down isn't made again, and strangers are nothing to each other", () => {
  const people = family({ Aaron: "m", Julia: "f" }, ["", "Aaron", "sibling"], ["Aaron", "Julia", "parent"]);
  assert.deepEqual(said(people.map(p => p.id === "Julia" ? { ...p, apart: ["you"] } : p)), []);
  assert.deepEqual(guesses(family({ Sam: "m", Avi: "m" }, ["", "Sam", "cousin"])).filter(g => g.of === YOU), []);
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

test("the invite asks what they don't eat only when it isn't known, and tells nobody anything private", () => {
  const text = (allergies: string) => decodeURIComponent(inviteLink([{ name: "Aaron Gold", phone: "(555) 201-3344", allergies, told: [] }], "Friday night", true));
  assert.equal(text(""), "sms:5552013344?&body=Hi Aaron, we’d love to have you all over for Friday night this week. Can you make it? Is there anything you don’t eat?");
  assert.equal(text("Sesame").endsWith("Can you make it?"), true);
});

test("a city tells two people with one name apart, and is searched", () => {
  const people = list({ cards: [saved("a", "Dovid", { city: "Lakewood, NJ" }), saved("b", "Dovid", { city: "Jerusalem" })] });
  assert.deepEqual([people.map(p => whichOne(p, people)).sort(), find(people, "lakewood").length], [["Jerusalem", "Lakewood, NJ"], 1]);
});

test("only what a guest can't eat is told, and the same allergy from both is said once", () => {
  const [sam] = list({ cards: [saved("a", "Sam", { allergies: "Sesame", notes: "Private", tags: ["Vegetarian", "Friend"], phone: "555" })] });
  assert.deepEqual(toTell(sam!, "Mali"), { by: "Mali", allergies: "Sesame", diet: ["Vegetarian"] });
  assert.equal(toTell({ allergies: "", tags: ["Friend"] }, "Mali"), null);
  const told = [{ by: "Mali", allergies: "sesame", diet: ["Gluten free"] }, { by: "Avi", allergies: "Nuts", diet: [] }];
  assert.deepEqual([allergiesOf({ ...sam!, told }), visitNote({ ...sam!, told })], ["Sesame; Nuts", "Allergies: Sesame; Nuts, Vegetarian, Gluten free"]);
});

test("an offer has names, how they're related and how many kids, and nothing else from any card", () => {
  const secret = { phone: "5551234", address: "12 Elm", city: "Lakewood", notes: "Private", allergies: "Nuts", tags: ["Stays over"] };
  const cards = [saved("m", "Mali", { ...secret, toYou: "spouse", gender: "f", family: "f", relations: [{ id: "k", kind: "child" }, { id: "s", kind: "sibling" }] }), saved("k", "Moshe", { ...secret, toYou: "child", gender: "m", family: "f", relations: [{ id: "m", kind: "parent" }] }),
    saved("s", "Shana", { ...secret, gender: "f", family: "g", relations: [{ id: "m", kind: "sibling" }] }), saved("z", "Stranger", secret)];
  const people = list({ cards }), all = offerFor(people.find(p => p.id === "m")!, people, [{ id: "f", name: "x", size: 4 }, { id: "g", name: "y", size: 3 }], { name: "Asher", gender: "m" });
  assert.deepEqual(all.people.map(o => [o.name, o.kind, o.isGiver]), [["Asher", "spouse", true], ["Shana", "sibling", false], ["Moshe", "child", false]]);
  assert.deepEqual([all.ties, all.homes], [[{ a: 0, b: 2, kind: "child" }], [{ who: [0, 2], kids: 2, isOwn: true }, { who: [1], kids: 2, isOwn: false }]]);
  assert.deepEqual([kidsWith(all, 1), kidsWith(all, 0)], [2, 0]);
  const sent = JSON.stringify(offerSchema.parse(all));
  for (const word of [...Object.values(secret).flat(), "Stranger"]) assert.equal(sent.includes(word), false, word);
  assert.equal(sent.includes('"id"'), false);
});

test("what is here already is said, and a second father or a friend with a sister's name starts unticked", () => {
  const here = list({ cards: [saved("t", "Tatty", { toYou: "parent", gender: "m" }), saved("s", "Sara", { tags: ["Friend"] }), saved("d", "Dovi", { toYou: "sibling", gender: "m" })] });
  const o = (name: string, kind: Kind, gender: Gender) => ({ name, kind, gender, follows: false, isGiver: false });
  assert.deepEqual(checked([o("Yaakov Klein", "parent", "m"), o("Ruth Klein", "parent", "f"), o("Sara", "sibling", "f"), o("dovi", "sibling", "m")], here, "").map(c => [c.here, c.isUnsure]), [[false, true], [false, false], [true, true], [true, false]]);
});

test("someone you are only connected to is on Beseder, but doesn't share your plan", () => {
  const [p] = list({ cards: [saved("a", "Aaron", { chavrusas: ["with-1"] })], sharing: [{ id: "with-1", name: "Aaron G", avatar: null, account: "u", plan: false, connected: true }] });
  assert.deepEqual([p!.name, p!.joined, p!.connected, p!.shares, p!.link, givenTags(p!)], ["Aaron", true, true, "", "with-1", []]);
});

test("a wife is offered the whole family, on both sides, and nobody else is offered any", () => {
  const people = family({ Mali: "f", Dad: "m", Shana: "f", Shmuli: "m", Aaron: "m", Ella: "f", Friend: "m" }, ["", "Mali", "spouse"], ["", "Aaron", "sibling"], ["Aaron", "Ella", "spouse"], ["Mali", "Dad", "parent"], ["Mali", "Shana", "sibling"], ["Shana", "Shmuli", "spouse"], ["Shana", "Dad", "parent"]);
  const to = (id: string, give?: string[]) => offerFor(people.find(p => p.id === id)!, people, [], { name: "Asher", gender: "m" }, give && new Set(give));
  const hers = to("Mali"), said = hers.ties.map(t => `${hers.people[t.b]!.name} is ${hers.people[t.a]!.name} ${t.kind}`).sort();
  assert.deepEqual(hers.people.map(o => [o.name, o.kind, o.follows]), [["Asher", "spouse", false], ["Dad", "parent", false], ["Shana", "sibling", false], ["Aaron", "siblinginlaw", true], ["Ella", "siblinginlaw", true], ["Shmuli", "siblinginlaw", true]]);
  assert.deepEqual(said, ["Aaron is Asher sibling", "Ella is Aaron spouse", "Shana is Dad child", "Shmuli is Shana spouse"]);
  for (const id of ["Aaron", "Dad", "Friend"]) assert.deepEqual([to(id).people, to(id).ties, to(id).homes], [[], [], []], id);
  assert.deepEqual([to("Mali", ["Shmuli"]).people.map(o => o.name), to("Mali", ["Shmuli"]).ties], [["Shmuli"], []], "nothing about anyone left out");
});
