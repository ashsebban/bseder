import { z } from "zod";
import { dayText } from "../../../lib/date";
import { GIVEN_TAGS, HOST_TAGS, MAX_TAGS } from "./tags";

// People is a private directory: one card for each person, whether or not they use Beseder. Nothing here is ever shown to anyone else.

const id = z.string().min(1).max(64);
const date = z.union([z.literal(""), z.iso.date()]);
export const tagSchema = z.string().trim().min(1).max(24);
export const STATUSES = ["", "Single", "Dating", "Engaged", "Married", "Separated", "Divorced", "Widowed", "Other"] as const;
/** What someone writes about a person. */
export const cardSchema = z.object({
  id,
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(40),
  allergies: z.string().trim().max(500),
  status: z.enum(STATUSES),
  relationships: z.string().trim().max(300),
  notes: z.string().trim().max(2000),
  visited: date,
  photo: z.union([z.literal(""), z.string().max(60000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)]),
  tags: z.array(tagSchema).max(MAX_TAGS).default([]),
});
/** What is saved. The rest is worked out by the app and never taken from a browser. */
export const savedSchema = cardSchema.extend({
  family: z.string().max(64).default(""),
  /** What connects the app to this person: their chavrusas, and sharing a plan. */
  chavrusas: z.array(id).max(60).default([]),
  /** Other ids they have on old meals, from when their name was typed again. */
  also: z.array(id).max(200).default([]),
  /** Taken out of People. Meals up to this day don't bring them back. */
  removed: date.default(""),
});
export const familySchema = z.object({ id, name: z.string().trim().min(1).max(120), size: z.number().int().min(1).max(30) });
export type Card = z.infer<typeof cardSchema>;
export type Saved = z.infer<typeof savedSchema>;
export type Family = z.infer<typeof familySchema>;

export interface Learning { id: string; subject: string; finished: boolean }
export interface Person extends Card {
  family: string;
  also: string[];
  learning: Learning[];
  /** Their picture in the app, for someone who joined a chavrusa. */
  avatar: string | null;
  /** They use Beseder, and are connected to you by a chavrusa or a shared plan. */
  joined: boolean;
  /** Set while you share a Shabbos plan with them. */
  shares: string;
  /** The last day of the last Shabbos they were on a meal for, and of the next one. */
  last: string;
  /** How many of the last sixty or so they were on a meal for. */
  times: number;
  coming: string;
}
export interface Directory { people: Person[]; families: Family[] }

export const blank = (id: string, name: string): Card => ({ id, name, phone: "", allergies: "", status: "", relationships: "", notes: "", visited: "", photo: "", tags: [] });
/** Only the parts someone writes, for sending. */
export const cardOf = (p: Card): Card => ({ id: p.id, name: p.name, phone: p.phone, allergies: p.allergies, status: p.status, relationships: p.relationships, notes: p.notes, visited: p.visited, photo: p.photo, tags: p.tags });
const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface Pieces {
  cards: Saved[];
  learning: (Learning & { name: string; avatar: string | null; /** The other person's account, if they joined. */ account: string | null })[];
  sharing?: { id: string; name: string; avatar: string | null; account: string }[];
  plans: { endsOn: string; guests: { id: string; name: string }[] }[];
  today: string;
}
/**
 * Puts everyone in one list: the cards, then the chavrusas and guests who don't have one yet. A chavrusa is matched by the card
 * it was linked to or by account, and so is someone sharing a plan, never by name, because two people can share a name. A name typed on a meal says nothing but
 * the name, so it goes with the one person who has it.
 */
export function directory({ cards, learning, sharing = [], plans, today }: Pieces): Person[] {
  const all = cards.map(c => ({ person: { ...cardOf(c), family: c.family, also: [...c.also], learning: [], avatar: null, joined: false, shares: "", last: "", times: 0, coming: "" } as Person, links: new Set(c.chavrusas), account: null as string | null, removed: c.removed }));
  type Entry = typeof all[number];
  const start = (id: string, name: string) => { const e: Entry = { person: { ...blank(id, name), family: "", also: [], learning: [], avatar: null, joined: false, shares: "", last: "", times: 0, coming: "" }, links: new Set(), account: null, removed: "" }; all.push(e); return e; };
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
    Object.assign(e.person, { shares: s.id, joined: true, avatar: e.person.avatar ?? s.avatar });
  }
  const counted = new Map<Entry, string>();
  for (const { endsOn, guests } of [...plans].sort((a, b) => b.endsOn.localeCompare(a.endsOn))) for (const g of guests) {
    let e = all.find(e => e.person.id === g.id || e.person.also.includes(g.id));
    if (!e) {
      const named = all.filter(e => sameName(e.person.name, g.name));
      if (named.length === 1) { e = named[0]!; e.person.also.push(g.id); } else e = start(g.id, g.name);
    }
    if (e.removed && endsOn <= e.removed) continue;
    e.removed = "";
    // Friday night and lunch of one Shabbos are one time.
    if (endsOn < today) { e.person.last ||= endsOn; if (counted.get(e) !== endsOn) e.person.times += 1; counted.set(e, endsOn); } else e.person.coming = endsOn;
  }
  return all.filter(e => !e.removed).map(e => e.person).sort((a, b) => a.name.localeCompare(b.name));
}

/** "this Shabbos", or the day for a later one. Plans are named by their last day, which on Yom Tov can be any day. */
export function comingText(day: string, thisWeek?: string): string {
  const what = new Date(day + "T12:00:00").getDay() === 6 ? "Shabbos" : "Yom Tov";
  return day === thisWeek ? (what === "Shabbos" ? "this Shabbos" : "this Yom Tov") : `${what}, ${dayText(day, "brief")}`;
}

/** From how many times someone is a regular guest. */
const OFTEN = 3;
/** Tags the app gives by itself, from what someone does together with them. */
export function givenTags(p: Pick<Person, "shares" | "learning" | "last" | "times" | "coming" | "visited">): string[] {
  return [p.shares ? "Shares your plan" : "", p.learning.some(l => !l.finished) ? "Chavrusa" : p.learning.length ? "Past chavrusa" : "", p.times >= OFTEN ? "Regular guest" : "", p.last || p.coming || p.visited ? "Shabbos guest" : ""].filter(Boolean);
}
/** The tags to show: one that says nothing new is left out. */
export const shownTags = (p: Person) => tagsOf(p).filter((t, _, all) => t !== "Shabbos guest" || !all.includes("Regular guest"));
/** Beside a name in a list, only the one that says most. Coming once is not worth a tag there. */
export const rowTag = (p: Person): string | undefined => tagsOf(p).find(t => t !== "Shabbos guest" && t !== "Past chavrusa" && !HOST_TAGS.includes(t));
/** What to know before cooking for them or making a bed. */
export const hostNote = (p: Pick<Person, "allergies" | "tags">) => [p.allergies && `Allergies: ${p.allergies}`, ...HOST_TAGS.filter(t => p.tags.includes(t))].filter(Boolean).join(", ");
/** Two people with one name need something to tell them apart. Nobody else has a line under their name. */
export const whichOne = (p: Person, all: readonly Person[]) => all.some(o => o.id !== p.id && sameName(o.name, p.name)) ? aboutText(p) : "";
/** What you do together now, and if nothing, how you know them. */
export function aboutText(p: Person, thisWeek?: string): string {
  const learning = p.learning.find(l => !l.finished), came = [p.last, p.visited].sort().at(-1);
  return learning ? `Learning ${learning.subject}` : p.coming ? `Coming ${comingText(p.coming, thisWeek)}` : p.shares ? "Shares your plan" : p.tags[0] ?? (came ? `Last came ${dayText(came, "brief")}` : "");
}
export const tagsOf = (p: Person) => [...new Set([...givenTags(p), ...p.tags])];
/** Every tag in use and how many have it: the app's own first, then theirs by name. */
export function allTags(people: readonly Person[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of people) for (const t of tagsOf(p)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const place = (t: string) => GIVEN_TAGS.includes(t) ? GIVEN_TAGS.indexOf(t) : GIVEN_TAGS.length;
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => place(a.tag) - place(b.tag) || a.tag.localeCompare(b.tag));
}
/** Every word typed is somewhere in the name, the tags, the family or what is written about them. */
export function find(people: readonly Person[], families: readonly Family[], words: string): Person[] {
  const asked = words.toLowerCase().split(/\s+/).filter(Boolean);
  if (!asked.length) return [...people];
  return people.filter(p => {
    const text = [p.name, ...tagsOf(p), families.find(f => f.id === p.family)?.name, p.relationships, p.notes, p.allergies, ...p.learning.map(l => l.subject)].join(" ").toLowerCase();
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
/** The ones in a family who don't have a card, such as children. Giving someone a card takes one of these places. */
export const unnamed = (family: Family, members: number) => Math.max(0, family.size - members);

interface Guest { id: string; name: string; others?: number }
/** Puts people on a meal's list. Whoever is there already stays once, and the ones without a card come with the first of them. */
export function invite(guests: readonly Guest[], people: readonly Person[], others: number): Guest[] {
  const next = [...guests];
  people.forEach((p, i) => {
    const at = next.findIndex(g => g.id === p.id || p.also.includes(g.id)), more = i === 0 && others > 0 ? { others } : {};
    if (at < 0) next.push({ id: p.id, name: p.name, ...more }); else next[at] = { ...next[at]!, ...more };
  });
  return next;
}
