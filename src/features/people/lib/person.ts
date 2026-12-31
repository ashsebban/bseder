import { z } from "zod";
import { dayText } from "../../../lib/date";
import { kinOf, YOU } from "./guesses";
import type { Waiting } from "./offer";
import { genderSchema, kindSchema, relationSchema, wordFor, type Gender, type Kind, type Relation } from "./relations";
import { TAG_ORDER, VISIT_TAGS, MAX_TAGS } from "./tags";

// People is a private directory: one card for each person, whether or not they use Beseder. What someone writes isn't shown to anyone else, except `toTell` and what they choose to give in an `offerFor`.

const id = z.string().min(1).max(64);
const date = z.union([z.literal(""), z.iso.date()]);
export const tagSchema = z.string().trim().min(1).max(24);
export const STATUSES = ["", "Single", "Dating", "Engaged", "Married", "Separated", "Divorced", "Widowed", "Other"] as const;
/** What someone writes about a person. */
export const cardSchema = z.object({
  id,
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40),
  /** For finding their house. */
  address: z.string().trim().max(200).default(""),
  /** "Brooklyn, NY" or "Jerusalem". */
  city: z.string().trim().max(80).default(""),
  allergies: z.string().trim().max(500),
  status: z.enum(STATUSES),
  relationships: z.string().trim().max(300),
  notes: z.string().trim().max(2000),
  visited: date,
  photo: z.union([z.literal(""), z.string().max(60000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)]),
  tags: z.array(tagSchema).max(MAX_TAGS).default([]),
});
/** What is saved. The rest is worked out by the app and never taken from a browser. */
export const MAX_RELATIONS = 40;
export const savedSchema = cardSchema.extend({
  /** Who they come with. */
  family: z.string().max(64).default(""),
  relations: z.array(relationSchema).max(MAX_RELATIONS).default([]),
  /** What they are to the one whose list this is: "sibling" for my brother. */
  toYou: z.union([z.literal(""), kindSchema]).default(""),
  /** Who they are not related to after all, so it isn't suggested again. "you" is the one whose list this is. */
  apart: z.array(z.string().max(64)).max(200).default([]),
  /** Known from a word like "brother", and used only to choose such words. */
  gender: genderSchema.default(""),
  /** What connects the app to this person: their chavrusas, and sharing a plan. */
  chavrusas: z.array(id).max(60).default([]),
  /** Other ids they have on old meals, from when their name was typed again. */
  also: z.array(id).max(200).default([]),
  /** Taken out of People. Meals up to this day don't bring them back. */
  removed: date.default(""),
});
export type Card = z.infer<typeof cardSchema>;
export type Saved = z.infer<typeof savedSchema>;
/** A household. `size` counts everyone, with a card or not. */
export interface Family { id: string; name: string; size: number }

export interface Learning { id: string; subject: string; finished: boolean }
export interface Person extends Card {
  family: string;
  relations: Relation[];
  toYou: Kind | "";
  gender: Gender;
  apart: string[];
  /** Who else they are related to, and what they are to you, worked out from everyone's relations. Never saved. */
  kin: Relation[];
  kinToYou: Kind | "";
  /** What the ones you share your plan with wrote that they can't or don't eat. Only for guests on that plan. Never saved here. */
  told: Told[];
  also: string[];
  learning: Learning[];
  /** Their picture in the app, for someone who joined a chavrusa. */
  avatar: string | null;
  /** They use Beseder, and are connected to you by a chavrusa or a shared plan. */
  joined: boolean;
  /** Set while you share a Shabbos plan with them. */
  shares: string;
  /** A name for their account that gives nothing away, while you share a plan or are connected. */
  link: string;
  /** The name on their own account, to see who it really is. */
  joinedAs: string;
  /** You both said yes to knowing each other here. */
  connected: boolean;
  /** You sent them a link they haven't used, or offered them their family and they haven't answered. */
  invited: boolean;
  /** The last day of the last Shabbos they were on a meal for, and of the next one. */
  last: string;
  /** How many of the last sixty or so they were on a meal for. */
  times: number;
  coming: string;
  /** The same, for eating at theirs. */
  lastHosted: string;
  hosted: number;
  going: string;
}
export interface Told { by: string; allergies: string; diet: string[] }
/** `offer`: a husband or wife can save you typing the family in. */
export interface Directory { people: Person[]; families: Family[]; offer?: Waiting }

export const blank = (id: string, name: string): Card => ({ id, name, phone: "", address: "", city: "", allergies: "", status: "", relationships: "", notes: "", visited: "", photo: "", tags: [] });
/** Someone with nothing known about them but a name. */
export const stranger = (id: string, name: string): Person => ({ ...blank(id, name), family: "", relations: [], toYou: "", gender: "", apart: [], kin: [], kinToYou: "", told: [], also: [], learning: [], avatar: null, joined: false, shares: "", link: "", joinedAs: "", connected: false, invited: false, last: "", times: 0, coming: "", lastHosted: "", hosted: 0, going: "" });
/** Only the parts someone writes, for sending. */
export const cardOf = (p: Card): Card => ({ id: p.id, name: p.name, phone: p.phone, address: p.address, city: p.city, allergies: p.allergies, status: p.status, relationships: p.relationships, notes: p.notes, visited: p.visited, photo: p.photo, tags: p.tags });
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Pieces {
  cards: Saved[];
  learning: (Learning & { name: string; avatar: string | null; /** The other person's account, if they joined. */ account: string | null })[];
  sharing?: { id: string; name: string; avatar: string | null; account: string; /** False when they are only connected. */ plan?: boolean; connected?: boolean }[];
  /** Who came, and whose house they went to. */
  plans: { endsOn: string; guests: { id: string; name: string }[]; hosts?: { id: string; name: string }[] }[];
  today: string;
}
/**
 * Puts everyone in one list: the cards, then the chavrusas and guests who don't have one yet. A chavrusa is matched by the card
 * it was linked to or by account, and so is someone sharing a plan, never by name, because two people can share a name. A name typed on a meal says nothing but
 * the name, so it goes with the one person who has it.
 */
export function directory({ cards, learning, sharing = [], plans, today }: Pieces): Person[] {
  const all = cards.map(c => ({ person: { ...cardOf(c), family: c.family, relations: c.relations, toYou: c.toYou, gender: c.gender, apart: c.apart, kin: [], kinToYou: "", told: [], also: [...c.also], learning: [], avatar: null, joined: false, shares: "", link: "", joinedAs: "", connected: false, invited: false, last: "", times: 0, coming: "", lastHosted: "", hosted: 0, going: "" } as Person, links: new Set(c.chavrusas), account: null as string | null, removed: c.removed }));
  type Entry = typeof all[number];
  const start = (id: string, name: string) => { const e: Entry = { person: stranger(id, name), links: new Set(), account: null, removed: "" }; all.push(e); return e; };
  const linked = (id: string) => all.find(e => e.links.has(id));
  const isThem = (id: string, account: string | null) => linked(id) ?? all.find(e => e.account !== null && e.account === account) ?? all.find(e => e.person.id === id);
  for (const s of sharing) { const e = linked(s.id); if (e) e.account = s.account; }
  for (const c of [...learning].sort((a, b) => Number(!linked(a.id)) - Number(!linked(b.id)))) {
    const e = isThem(c.id, c.account) ?? start(c.id, c.name);
    e.person.learning.push({ id: c.id, subject: c.subject, finished: c.finished });
    if (c.account) { e.account = c.account; e.person.joined = true; e.person.avatar ??= c.avatar; }
    e.removed = "";
  }
  for (const s of sharing) {
    const e = isThem(s.id, s.account) ?? start(s.id, s.name);
    Object.assign(e, { account: s.account, removed: "" });
    Object.assign(e.person, { link: s.id, joinedAs: s.name, shares: s.plan === false ? "" : s.id, connected: !!s.connected, joined: true, avatar: e.person.avatar ?? s.avatar });
  }
  function find(g: { id: string; name: string }): Entry {
    const known = all.find(e => e.person.id === g.id || e.person.also.includes(g.id));
    if (known) return known;
    const named = all.filter(e => sameName(e.person.name, g.name));
    if (named.length !== 1) return start(g.id, g.name);
    named[0]!.person.also.push(g.id);
    return named[0]!;
  }
  for (const { endsOn, guests, hosts = [] } of [...plans].sort((a, b) => b.endsOn.localeCompare(a.endsOn))) {
    // Friday night and lunch of one Shabbos are one time.
    const came = new Set(guests.map(find)), went = new Set(hosts.map(find));
    for (const e of new Set([...came, ...went])) {
      if (e.removed && endsOn <= e.removed) continue;
      e.removed = "";
      const p = e.person, isPast = endsOn < today;
      if (came.has(e)) { if (isPast) { p.last ||= endsOn; p.times += 1; } else p.coming = endsOn; }
      if (went.has(e)) { if (isPast) { p.lastHosted ||= endsOn; p.hosted += 1; } else p.going = endsOn; }
    }
  }
  const here = new Set(all.filter(e => !e.removed).map(e => e.person.id));
  for (const e of all) e.person.relations = e.person.relations.filter(r => here.has(r.id));
  const people = all.filter(e => !e.removed).map(e => e.person), kin = kinOf(people);
  for (const p of people) {
    p.kin = [...(kin.get(p.id) ?? [])].flatMap(([id, kind]) => id === YOU ? [] : [{ id, kind }]);
    p.kinToYou = kin.get(YOU)?.get(p.id) ?? "";
  }
  return people.sort((a, b) => a.name.localeCompare(b.name));
}

/** "this Shabbos", or the day for a later one. Plans are named by their last day, which on Yom Tov can be any day. */
export function comingText(day: string, thisWeek?: string): string {
  const what = new Date(day + "T12:00:00").getDay() === 6 ? "Shabbos" : "Yom Tov";
  return day === thisWeek ? (what === "Shabbos" ? "this Shabbos" : "this Yom Tov") : `${what}, ${dayText(day, "brief")}`;
}

/** From how many times someone is a super guest, or a super host. */
const OFTEN = 3;
/** Tags the app gives by itself, from what someone does together with them. */
export function givenTags(p: Pick<Person, "shares" | "learning" | "last" | "times" | "coming" | "visited" | "lastHosted" | "hosted" | "going">): string[] {
  return [p.shares ? "Shares your plan" : "", p.learning.some(l => !l.finished) ? "Chavrusa" : p.learning.length ? "Past chavrusa" : "",
    p.hosted >= OFTEN ? "Super host" : p.lastHosted || p.going ? "Host" : "", p.times >= OFTEN ? "Super guest" : p.last || p.coming || p.visited ? "Guest" : ""].filter(Boolean);
}
/** Added by hand, without Host for a Super host. */
const theirTags = (p: Person) => { const given = givenTags(p); return p.tags.filter(t => !given.includes(`Super ${t.toLowerCase()}`)); };
/** More of a host than a guest, so a meal with them starts at their house. */
export const isHost = (p: Person) => { const all = groupsOf(p); return (all.includes("Host") || all.includes("Super host")) && !all.includes("Guest") && !all.includes("Super guest"); };
/** What says most about someone comes first: what they are to you often, then how you know them, then what happened once. */
const FIRST = ["Shares your plan", "Chavrusa", "Super host", "Super guest"], LAST = ["Host", "Guest", "Past chavrusa"];
const rank = (t: string) => t === "Rav" ? -1 : FIRST.includes(t) ? 0 : VISIT_TAGS.includes(t) ? 3 : LAST.includes(t) ? 2 : 1;
/** What they are to you, such as "Brother". It says more than anything else. */
export const kindToYou = (p: Pick<Person, "toYou" | "kinToYou">): Kind | "" => p.kinToYou && (!p.toYou || p.toYou === "inlaw") ? p.kinToYou : p.toYou;
export const yourWord = (p: Pick<Person, "toYou" | "kinToYou" | "gender">) => { const kind = kindToYou(p); return kind && wordFor(kind, p.gender); };
export const tagsOf = (p: Person) => [...new Set([yourWord(p), ...[...givenTags(p), ...theirTags(p).filter(t => !kindToYou(p) || t !== "Family")].sort((a, b) => rank(a) - rank(b))])].filter(Boolean);
/** For narrowing the list down: every relative of yours is Family. */
export const groupsOf = (p: Person) => [...new Set([...(kindToYou(p) ? ["Family"] : []), ...givenTags(p), ...theirTags(p)])];
/** Beside a name in a list, only the first. What to know for a visit is for planning a meal. */
export const rowTag = (p: Person): string | undefined => tagsOf(p).find(t => !VISIT_TAGS.includes(t));
/** What they don't eat, of all the tags. */
const DIET = ["Vegetarian", "Gluten free"];
const once = (all: string[]) => all.filter((t, i) => t.trim() && all.findIndex(o => o.trim().toLowerCase() === t.trim().toLowerCase()) === i);
/** Yours and what you were told, each once. */
export const allergiesOf = (p: Pick<Person, "allergies" | "told">) => once([p.allergies, ...p.told.map(t => t.allergies)]).join("; ");
export const dietOf = (p: Pick<Person, "tags" | "told">) => DIET.filter(t => p.tags.includes(t) || p.told.some(o => o.diet.includes(t)));
/** The only two things about a guest that go to whoever shares the plan. */
export const toTell = (p: Pick<Person, "allergies" | "tags">, by: string): Told | null => { const diet = DIET.filter(t => p.tags.includes(t)); return p.allergies || diet.length ? { by, allergies: p.allergies, diet } : null; };
/** What to know before cooking for them or making a bed. */
export const visitNote = (p: Pick<Person, "allergies" | "tags" | "told">) => [allergiesOf(p) && `Allergies: ${allergiesOf(p)}`, ...VISIT_TAGS.filter(t => p.tags.includes(t) || dietOf(p).includes(t))].filter(Boolean).join(", ");
/** Two people with one name need something to tell them apart. Nobody else has a line under their name. */
export const whichOne = (p: Person, all: readonly Person[]) => all.some(o => o.id !== p.id && sameName(o.name, p.name)) ? aboutText(p) : "";
/** What you do together now, and if nothing, how you know them. */
export function aboutText(p: Person, thisWeek?: string): string {
  const learning = p.learning.find(l => !l.finished), came = [p.last, p.visited].sort().at(-1);
  return learning ? `Learning ${learning.subject}` : p.going ? `Hosting you ${comingText(p.going, thisWeek)}` : p.coming ? `Coming ${comingText(p.coming, thisWeek)}` : p.shares ? "Shares your plan" : p.city || p.tags[0] || (came ? `Last came ${dayText(came, "brief")}` : "");
}
/** Every tag in use and how many have it: the app's own first, then theirs by name. */
export function allTags(people: readonly Person[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of people) for (const t of groupsOf(p)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const place = (t: string) => TAG_ORDER.includes(t) ? TAG_ORDER.indexOf(t) : TAG_ORDER.length;
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => place(a.tag) - place(b.tag) || a.tag.localeCompare(b.tag));
}
/** Every word typed is somewhere in the name, the tags or what is written about them. */
export function find(people: readonly Person[], words: string): Person[] {
  const asked = words.toLowerCase().split(/\s+/).filter(Boolean);
  if (!asked.length) return [...people];
  return people.filter(p => {
    const text = [p.name, ...tagsOf(p), ...groupsOf(p), p.city, p.relationships, p.notes, p.allergies, ...p.learning.map(l => l.subject)].join(" ").toLowerCase();
    return asked.every(w => text.includes(w));
  });
}
/** Whoever this is on a meal, under any id they have had. */
export const personFor = (people: readonly Person[], guestId: string) => people.find(p => p.id === guestId || p.also.includes(guestId));
/** The one person with exactly this name, so typing it doesn't make them twice. */
export function named(people: readonly Person[], name: string): Person | undefined {
  const found = people.filter(p => sameName(p.name, name));
  return found.length === 1 ? found[0] : undefined;
}
export const membersOf = (people: readonly Person[], family: Family) => people.filter(p => p.family === family.id);
/** Whose child is in the same household is one of the kids, whatever their age. */
export const splitHome = (members: readonly Person[]) => { const isKid = (p: Person) => p.relations.some(r => (r.kind === "parent" || r.kind === "stepparent") && members.some(m => m.id === r.id)); return { adults: members.filter(m => !isKid(m)), named: members.filter(isKid) }; };
/** The ones in a family who don't have a card, such as children. Giving someone a card takes one of these places. */
export const unnamed = (family: Family, members: number) => Math.max(0, family.size - members);

interface Guest { id: string; name: string; others?: number }
/** Puts the ones chosen from a household on a meal's list, in place of whoever of them was on it. The kids without a card come with the first of them. */
export function setParty(guests: readonly Guest[], household: readonly Person[], chosen: ReadonlySet<string>, /** Null leaves how many come with each as it is. */ kids: number | null): Guest[] {
  const who = (g: Guest) => household.find(p => p.id === g.id || p.also.includes(g.id)), at = guests.findIndex(who);
  const party = household.filter(p => chosen.has(p.id)).map((p, i) => { const now = guests.find(g => who(g) === p); return { id: now?.id ?? p.id, name: now?.name ?? p.name, ...(kids === null ? (now?.others ? { others: now.others } : {}) : i === 0 && kids > 0 ? { others: kids } : {}) }; });
  const rest = guests.filter(g => !who(g)), spot = at < 0 ? rest.length : guests.slice(0, at).filter(g => !who(g)).length;
  return [...rest.slice(0, spot), ...party, ...rest.slice(spot)];
}
/** Who of a household is on a meal's list, and how many kids. */
export function partyOf(guests: readonly Guest[], household: readonly Person[]): { chosen: Set<string>; kids: number } {
  const on = household.flatMap(p => { const g = guests.find(g => g.id === p.id || p.also.includes(g.id)); return g ? [{ id: p.id, others: g.others ?? 0 }] : []; });
  return { chosen: new Set(on.map(o => o.id)), kids: on.reduce((sum, o) => sum + o.others, 0) };
}
