import { z } from "zod";
import { kindTo } from "./guesses";
import { kindToYou, membersOf, sameName, unnamed, type Family, type Person } from "./person";
import { genderSchema, kindSchema, ORDER, type Gender, type Kind } from "./relations";

// What a husband or wife is offered, to save typing the family in: names, how they're related, and how many kids. Nothing else from any card.
// Only them: anyone else knows their own family, and would wonder why you have it written down.

const at = z.number().int().min(0).max(79);
const offeredSchema = z.object({ name: z.string().min(1).max(120), gender: genderSchema, kind: kindSchema,
  /** Follows from the others, such as a sister's husband. */ follows: z.boolean(),
  /** The one who offers it. */ isGiver: z.boolean() });
export const offerSchema = z.object({
  people: z.array(offeredSchema).max(80),
  /** `b` is `a`'s `kind`. Each pair once. */
  ties: z.array(z.object({ a: at, b: at, kind: kindSchema })).max(400),
  /** Who lives together, and how many kids there have no name. The first is their own, if it has anyone. */
  homes: z.array(z.object({ who: z.array(at).min(1).max(30), kids: z.number().int().min(0).max(30), isOwn: z.boolean() })).max(80),
});
export type Offer = z.infer<typeof offerSchema>;
export type Choice = Offer["people"][number] & { id: string };
/** The one whose list it is, in the list to choose from. */
export const GIVER = "you";

/** What is offered, to look over before it is sent. `give` leaves out everyone else. */
export function offerFor(p: Person, people: readonly Person[], families: readonly Family[], giver: { name: string; gender: Gender }, give?: ReadonlySet<string>, hasKids = true): Omit<Offer, "people"> & { people: Choice[] } {
  const isSpouse = kindToYou(p) === "spouse";
  const all: Choice[] = people.flatMap(o => {
    const kind = o.id === p.id ? null : kindTo(p, o.id);
    return isSpouse && kind ? [{ id: o.id, name: o.name, gender: o.gender, kind, follows: !p.relations.some(r => r.id === o.id), isGiver: false }] : [];
  });
  if (isSpouse) all.push({ id: GIVER, name: giver.name, gender: giver.gender, kind: "spouse", follows: false, isGiver: true });
  const chosen = all.filter(o => !give || give.has(o.id)).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.name.localeCompare(b.name)).slice(0, 80);
  const place = new Map(chosen.map((o, i) => [o.id, i])), ties: Offer["ties"] = [];
  const tie = (a: string, b: string, kind: Kind) => { const x = place.get(a), y = place.get(b); if (x !== undefined && y !== undefined && ties.length < 400 && !ties.some(t => (t.a === x && t.b === y) || (t.a === y && t.b === x))) ties.push({ a: x, b: y, kind }); };
  for (const o of people) { for (const r of o.relations) tie(o.id, r.id, r.kind); if (o.toYou) tie(GIVER, o.id, o.toYou); }
  const homes = families.flatMap(f => {
    const members = membersOf(people, f), isOwn = members.some(m => m.id === p.id);
    const who = [...(isOwn ? [GIVER] : []), ...members.map(m => m.id)].flatMap(id => place.get(id) ?? []);
    // Kids only go with someone, and in their own home with the husband or wife.
    const kids = hasKids || !isOwn ? unnamed(f, members.length) : 0, hasPlace = isOwn ? who.some(i => chosen[i]!.kind === "spouse") : who.length > 0;
    return hasPlace && (who.length > 1 || kids) ? [{ who, kids, isOwn }] : [];
  }).sort((a, b) => Number(b.isOwn) - Number(a.isOwn));
  return { people: chosen, ties, homes };
}
/** Someone offered, beside who is here already. `here`: a card with this name. `isUnsure`: that may be someone else, or there is a father here by another name, so it starts unticked. */
export type Checked = Offer["people"][number] & { here: boolean; isUnsure: boolean };
export interface Waiting extends Omit<Offer, "people"> { id: string; from: string; people: Checked[] }
export function checked(offered: Offer["people"], people: readonly Person[], giverLink: string): Checked[] {
  return offered.map(o => {
    const named = o.isGiver ? people.filter(p => p.link === giverLink) : people.filter(p => sameName(p.name, o.name)), had = named.length === 1 ? named[0] : undefined;
    const isTaken = (o.kind === "spouse" || o.kind === "parent") && people.some(p => p.toYou === o.kind && (o.kind === "spouse" || !p.gender || !o.gender || p.gender === o.gender) && p !== had);
    return { ...o, here: !o.isGiver && named.length > 0, isUnsure: isTaken || (!o.isGiver && named.length > 0 && (!had || (kindToYou(had) !== o.kind))) };
  });
}
export const ownKids = (offer: Pick<Offer, "homes">) => offer.homes.find(h => h.isOwn)?.kids ?? 0;
/** Kids without a name in someone else's home, said beside the first of that home. */
export const kidsWith = (offer: Pick<Offer, "homes">, at: number) => offer.homes.find(h => !h.isOwn && h.who[0] === at)?.kids ?? 0;
