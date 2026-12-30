import { z } from "zod";
import { kindToYou, membersOf, unnamed, type Family, type Person } from "./person";
import { backOf, genderSchema, kindSchema, type Gender, type Kind } from "./relations";

// What someone who joins is offered, to save typing their own family in: names and how they're related, and nothing else from any card.

const CLOSE: readonly Kind[] = ["spouse", "parent", "stepparent", "sibling", "stepsibling", "child", "stepchild"];
const offeredSchema = z.object({ name: z.string().min(1).max(120), gender: genderSchema, kind: kindSchema,
  /** Lives with them. */ home: z.boolean(),
  /** What they are to the husband or wife. */ toSpouse: kindSchema.nullable(),
  /** The one who invited them. */ isGiver: z.boolean() });
export const offerSchema = z.object({ people: z.array(offeredSchema).max(41), kids: z.number().int().min(0).max(30) });
export type Offered = z.infer<typeof offeredSchema>;
export type Offer = z.infer<typeof offerSchema>;
/** The one whose list it is, in the list to choose from. */
export const GIVER = "you";

/** Everyone who could be offered, to look over before it is sent. The husband or wife is first, because the kids go with them. */
export function offerFor(p: Person, people: readonly Person[], families: readonly Family[], giver: { name: string; gender: Gender }): { people: (Offered & { id: string })[]; kids: number } {
  const home = families.find(f => f.id === p.family), said = new Map(p.relations.map(r => [r.id, r.kind])), spouse = people.find(o => said.get(o.id) === "spouse"), mine = kindToYou(p);
  const theirs = people.flatMap(o => { const kind = said.get(o.id); return kind && CLOSE.includes(kind) ? [{ id: o.id, name: o.name, gender: o.gender, kind, home: !!home && o.family === home.id, toSpouse: spouse?.relations.find(r => r.id === o.id)?.kind ?? null, isGiver: false }] : []; });
  return {
    people: [...theirs, ...(mine ? [{ id: GIVER, name: giver.name, gender: giver.gender, kind: backOf(mine), home: false, toSpouse: null, isGiver: true }] : [])].sort((a, b) => CLOSE.indexOf(a.kind) - CLOSE.indexOf(b.kind) || Number(a.isGiver) - Number(b.isGiver)),
    kids: home && spouse?.family === home.id ? unnamed(home, membersOf(people, home).length) : 0,
  };
}
