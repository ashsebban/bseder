import { z } from "zod";

// Two things, kept apart. A household comes together: a couple and their kids. A relation only says who someone is: Aaron is
// Asher's brother, and inviting one never invites the other.

/** For each: what a man, a woman, and someone we can't tell about is called, and what it makes the other one. */
const KINDS = {
  spouse: { words: ["Husband", "Wife", "Spouse"], back: "spouse" },
  child: { words: ["Son", "Daughter", "Child"], back: "parent" },
  parent: { words: ["Father", "Mother", "Parent"], back: "child" },
  sibling: { words: ["Brother", "Sister", "Sibling"], back: "sibling" },
  grandparent: { words: ["Grandfather", "Grandmother", "Grandparent"], back: "grandchild" },
  grandchild: { words: ["Grandson", "Granddaughter", "Grandchild"], back: "grandparent" },
  uncle: { words: ["Uncle", "Aunt", "Uncle or aunt"], back: "nephew" },
  nephew: { words: ["Nephew", "Niece", "Nephew or niece"], back: "uncle" },
  cousin: { words: ["Cousin", "Cousin", "Cousin"], back: "cousin" },
  parentinlaw: { words: ["Father-in-law", "Mother-in-law", "Parent-in-law"], back: "childinlaw" },
  childinlaw: { words: ["Son-in-law", "Daughter-in-law", "Child-in-law"], back: "parentinlaw" },
  siblinginlaw: { words: ["Brother-in-law", "Sister-in-law", "Sibling-in-law"], back: "siblinginlaw" },
  stepparent: { words: ["Stepfather", "Stepmother", "Stepparent"], back: "stepchild" },
  stepchild: { words: ["Stepson", "Stepdaughter", "Stepchild"], back: "stepparent" },
  stepsibling: { words: ["Stepbrother", "Stepsister", "Stepsibling"], back: "stepsibling" },
  // From before the other in-laws. Not offered any more.
  inlaw: { words: ["In-law", "In-law", "In-law"], back: "inlaw" },
} as const;
export type Kind = keyof typeof KINDS;
export const kindSchema = z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]);
export const genderSchema = z.enum(["", "m", "f"]);
export type Gender = z.infer<typeof genderSchema>;
/** `id` is this person's `kind`. */
export const relationSchema = z.object({ id: z.string().min(1).max(64), kind: kindSchema });
export type Relation = z.infer<typeof relationSchema>;

export const wordFor = (kind: Kind, gender: Gender) => KINDS[kind].words[gender === "m" ? 0 : gender === "f" ? 1 : 2];
/** Whether a word is one of these, such as "Brother". */
export const isRelative = (word: string) => Object.values(KINDS).some(k => (k.words as readonly string[]).includes(word));
export const backOf = (kind: Kind): Kind => KINDS[kind].back;
/** The closest first. From CLOSEST on, it is the in-laws and the wider family. */
export const ORDER: readonly Kind[] = ["spouse", "parent", "stepparent", "sibling", "stepsibling", "child", "stepchild", "parentinlaw", "siblinginlaw", "childinlaw", "inlaw", "grandparent", "grandchild", "uncle", "cousin", "nephew"];
export const CLOSEST = 7;
/** Who usually comes along. Anyone can be changed. */
export const isTogether = (kind: Kind) => kind === "spouse" || kind === "child" || kind === "stepchild";

export interface Choice { word: string; kind: Kind; gender: Gender }
/** The words to choose from, a few first and the rest behind More, in groups. What is known already leaves out the ones that can't be. */
export function choices({ gender, other, isMarried }: { /** The one being described. */ gender: Gender; /** Whose relative they are. */ other: Gender; /** Either already has a husband or wife. */ isMarried?: boolean }): { first: Choice[]; more: { title: string; words: Choice[] }[] } {
  const both = (kind: Kind): Choice[] => {
    const all = (["m", "f"] as const).map(g => ({ word: wordFor(kind, g), kind, gender: g as Gender }));
    if (all[0]!.word === all[1]!.word) return [{ ...all[0]!, gender: "" }];
    return all.filter(c => (!gender || c.gender === gender) && (kind !== "spouse" || !other || c.gender !== other));
  };
  return { first: [...(isMarried ? [] : both("spouse")), ...both("child"), ...both("parent"), ...both("sibling")], more: [
    { title: "Extended family", words: [...both("grandparent"), ...both("grandchild"), ...both("uncle"), ...both("nephew"), ...both("cousin")] },
    { title: "In-laws", words: [...both("parentinlaw"), ...both("siblinginlaw"), ...both("childinlaw")] },
    { title: "Step family", words: [...both("stepparent"), ...both("stepsibling"), ...both("stepchild")] },
  ] };
}

const first = (name: string) => name.trim().split(/\s+/)[0]!, last = (name: string) => { const parts = name.trim().split(/\s+/); return parts.length > 1 ? parts.at(-1)! : ""; };
export const listOf = (names: readonly string[]) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
export const kidsText = (n: number) => `${n} ${n === 1 ? "kid" : "kids"}`;
/** "Asher and Sarah Gold", or "Asher Gold and 3 kids" when there is only one name. */
export function householdName(names: readonly string[], kids: number): string {
  if (names.length < 2) return listOf([...names, ...(kids ? [kidsText(kids)] : [])]);
  const surnames = new Set(names.map(last)), shared = surnames.size === 1 ? last(names[0]!) : "";
  return shared ? `${listOf(names.map(first))} ${shared}` : listOf(names.map(n => names.length > 2 ? first(n) : n));
}
export { first as firstName };
