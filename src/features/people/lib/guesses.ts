import type { Person } from "./person";
import { backOf, type Gender, type Kind, type Relation } from "./relations";

// What follows from who is whose parent, child, brother, sister, husband or wife, in two kinds:
// `kinOf` is true by definition (a wife's mother is a mother-in-law), so it just shows, is never saved, and changes when they do.
// `guesses` are likely (a brother's mother is my mother) but not in every family, because of second marriages, so they are only suggested.

/** The one whose list this is, who has no card. */
export const YOU = "";
type Table = Partial<Record<Kind, Partial<Record<Kind, Kind>>>>;
type Ties = Map<string, Map<string, Kind>>;
type Known = Pick<Person, "id" | "relations" | "toYou" | "apart">;

/** For someone's X, what the X's Y is to them. */
const TRUE_THEN: Table = {
  spouse: { parent: "parentinlaw", sibling: "siblinginlaw" },
  child: { spouse: "childinlaw", child: "grandchild" },
  sibling: { spouse: "siblinginlaw", child: "nephew" },
  parent: { parent: "grandparent", sibling: "uncle" },
};
/** And one step on from those: an uncle's wife, a wife's sister's husband. */
const AND_THEN: Table = {
  uncle: { spouse: "uncle", child: "cousin" },
  spouse: { nephew: "nephew", siblinginlaw: "siblinginlaw" },
};
const LIKELY: Table = {
  sibling: { parent: "parent", stepparent: "stepparent", sibling: "sibling", stepsibling: "stepsibling", grandparent: "grandparent", uncle: "uncle", cousin: "cousin" },
  parent: { spouse: "parent", child: "sibling", stepchild: "stepsibling" },
  stepparent: { child: "stepsibling" },
  child: { sibling: "child" },
  spouse: { child: "child" },
  stepchild: { sibling: "stepchild" },
  grandparent: { spouse: "grandparent" },
  grandchild: { sibling: "grandchild" },
  nephew: { sibling: "nephew" },
  cousin: { sibling: "cousin" },
};
const CLOSE: readonly Kind[] = ["parent", "child", "sibling"];

const put = (ties: Ties, a: string, b: string, kind: Kind) => ties.set(a, (ties.get(a) ?? new Map<string, Kind>()).set(b, kind));
/** Everything written down, from both sides. */
function written(people: readonly Known[]): Ties {
  const here = new Set(people.map(p => p.id)), ties: Ties = new Map();
  for (const p of people) {
    for (const r of p.relations) if (here.has(r.id)) put(ties, p.id, r.id, r.kind);
    if (p.toYou) { put(ties, YOU, p.id, p.toYou); put(ties, p.id, YOU, backOf(p.toYou)); }
  }
  return ties;
}
/** They said these two are nothing to each other. */
function apartIn(people: readonly Known[]) {
  const said = new Map(people.map(p => [p.id, new Set(p.apart)]));
  return (a: string, b: string) => !!said.get(b)?.has(a || "you") || !!said.get(a)?.has(b || "you");
}
/** "In-law" was once all there was, so the exact word goes over it. */
const isVague = (was: Kind, now: Kind) => was === "inlaw" && now.endsWith("inlaw");

/** Who else everyone is to each other, and to you, beyond what is written down. */
export function kinOf(people: readonly Known[]): Ties {
  const known = written(people), kin: Ties = new Map(), isApart = apartIn(people);
  for (const table of [TRUE_THEN, AND_THEN]) {
    const more: [string, string, Kind][] = [], all = new Map([...known].map(([id, theirs]) => [id, new Map([...(kin.get(id) ?? []), ...theirs])]));
    for (const [of, theirs] of all) for (const [via, first] of theirs) for (const [who, second] of (table[first] && all.get(via)) || []) {
      const kind = table[first]![second], was = theirs.get(who);
      if (kind && who !== of && !(was && !isVague(was, kind)) && !isApart(of, who)) more.push([of, who, kind]);
    }
    for (const [of, who, kind] of more) if (!kin.get(of)?.has(who)) put(kin, of, who, kind);
  }
  return kin;
}
/** What `other` is to `p`: what is written down, and if nothing is, what follows. */
export function kindTo(p: { relations: readonly Relation[]; kin: readonly Relation[] }, otherId: string): Kind | null {
  const is = (r: Relation) => r.id === otherId, said = p.relations.find(is)?.kind, follows = p.kin.find(is)?.kind;
  return said && !(follows && isVague(said, follows)) ? said : follows ?? null;
}

/** `who` is `of`'s `kind`, because of `via`. With `or`, it could as well be that, so it has to be asked. */
export interface Guess { of: string; who: string; via: string; kind: Kind; or?: Kind }
/** Everyone's to you, and between other people only parents, children and brothers and sisters. The rest follows from those. */
export function guesses(people: readonly Person[]): Guess[] {
  const byId = new Map(people.map(p => [p.id, p])), ties = written(people), kin = kinOf(people), isApart = apartIn(people);
  const gender = (id: string): Gender => byId.get(id)?.gender ?? "";
  /** Has a father already, when `parent` is a man. */
  const hasAnother = (child: string, parent: string) => [...(ties.get(child) ?? [])].some(([id, kind]) => kind === "parent" && id !== parent && !!gender(id) && gender(id) === gender(parent));
  const found = new Map<string, Guess>();
  for (const [of, known] of ties) for (const [via, first] of known) for (const [who, second] of ties.get(via) ?? []) {
    let kind = LIKELY[first]?.[second], or: Kind | undefined;
    if (!kind || who === YOU || who === of || isApart(of, who)) continue;
    if (known.has(who) || kin.get(of)?.has(who)) continue;
    if (kind === "parent" || kind === "child") {
      const [child, parent] = kind === "parent" ? [of, who] : [who, of], step = kind === "parent" ? "stepparent" : "stepchild";
      if (hasAnother(child, parent)) kind = step;
      else if ((kind === "parent" ? first : second) === "sibling" && hasAnother(via, parent)) or = step; // a brother with two fathers: which one is which?
    }
    // Between two others each pair is found from both sides. One is enough.
    if (of !== YOU && !(kind === "child" || kind === "stepchild" || (kind === "sibling" && of < who))) continue;
    const key = `${of} ${who}`, before = found.get(key);
    if (!before || (CLOSE.includes(kind) && !CLOSE.includes(before.kind)) || (kind === before.kind && or && !before.or)) found.set(key, { of, who, via, kind, ...(or ? { or } : {}) });
  }
  return [...found.values()];
}

/** The ones about somebody and their husband or wife, said from their side: "Aaron's mother", not "Julia's son". */
export function guessesFor(people: readonly Person[], ids: readonly string[]): Guess[] {
  const spouse = people.find(p => p.id === ids[0])?.relations.find(r => r.kind === "spouse")?.id;
  const isTheirs = (g: Guess) => [g.of, g.who, g.via].some(id => !!id && ids.includes(id)) || (!!spouse && g.of !== YOU && [g.of, g.who].includes(spouse));
  const isBackwards = (g: Guess) => g.of !== YOU && (g.who === ids[0] || (g.who === spouse && g.of !== ids[0]));
  return guesses(people).filter(isTheirs)
    .map(g => isBackwards(g) ? { ...g, of: g.who, who: g.of, kind: backOf(g.kind), ...(g.or ? { or: backOf(g.or) } : {}) } : g)
    .sort((a, b) => Number(!!a.or) - Number(!!b.or) || Number(a.of !== YOU) - Number(b.of !== YOU));
}
export const keyOf = (g: Guess) => [g.of, g.who].sort().join(" ");
