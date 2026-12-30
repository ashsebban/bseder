import { z } from "zod";
import { kindTo } from "./guesses";
import { kindToYou, membersOf, unnamed, type Family, type Person } from "./person";
import { backOf, genderSchema, kindSchema, ORDER, type Gender, type Kind } from "./relations";

// What someone who joins is offered, to save typing their own family in: names, how they're related, and how many kids. Nothing else from any card.
// A husband or wife is offered everyone in the family, on both sides. Anyone else is offered only their own close family.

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
  const mine = kindToYou(p), isSpouse = mine === "spouse", close = ORDER.indexOf("stepchild");
  const all: Choice[] = people.flatMap(o => {
    const kind = o.id === p.id ? null : kindTo(p, o.id);
    return kind && (isSpouse || (p.relations.some(r => r.id === o.id) && ORDER.indexOf(kind) <= close)) ? [{ id: o.id, name: o.name, gender: o.gender, kind, follows: !p.relations.some(r => r.id === o.id), isGiver: false }] : [];
  });
  if (mine) all.push({ id: GIVER, name: giver.name, gender: giver.gender, kind: backOf(mine), follows: false, isGiver: true });
  const chosen = all.filter(o => !give || give.has(o.id)).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.name.localeCompare(b.name)).slice(0, 80);
  const place = new Map(chosen.map((o, i) => [o.id, i])), ties: Offer["ties"] = [];
  const tie = (a: string, b: string, kind: Kind) => { const x = place.get(a), y = place.get(b); if (x !== undefined && y !== undefined && ties.length < 400 && !ties.some(t => (t.a === x && t.b === y) || (t.a === y && t.b === x))) ties.push({ a: x, b: y, kind }); };
  for (const o of people) { for (const r of o.relations) tie(o.id, r.id, r.kind); if (o.toYou) tie(GIVER, o.id, o.toYou); }
  const homes = families.flatMap(f => {
    const members = membersOf(people, f), isOwn = members.some(m => m.id === p.id);
    const who = [...(isOwn && isSpouse ? [GIVER] : []), ...members.map(m => m.id)].flatMap(id => place.get(id) ?? []);
    // Kids only go with someone, and in their own home with the husband or wife.
    const kids = hasKids || !isOwn ? unnamed(f, members.length) : 0, hasPlace = isOwn ? who.some(i => chosen[i]!.kind === "spouse") : who.length > 0;
    return hasPlace && (who.length > 1 || kids) ? [{ who, kids, isOwn }] : [];
  }).sort((a, b) => Number(b.isOwn) - Number(a.isOwn));
  return { people: chosen, ties, homes };
}
export const ownKids = (offer: Pick<Offer, "homes">) => offer.homes.find(h => h.isOwn)?.kids ?? 0;
