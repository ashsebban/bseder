import type { Person } from "./person";
import { backOf, type Gender, type Kind } from "./relations";

// What follows from what is known: my brother's mother is my mother. It is only ever suggested, because of second marriages.

/** The one whose list this is, who has no card. */
export const YOU = "";
/** `who` is `of`'s `kind`, because of `via`. With `or`, it could as well be that, so it has to be asked. */
export interface Guess { of: string; who: string; via: string; kind: Kind; or?: Kind }

/** For someone's X, what the X's Y is to them. */
const MEANS: Partial<Record<Kind, Partial<Record<Kind, Kind>>>> = {
  sibling: { parent: "parent", stepparent: "stepparent", sibling: "sibling", stepsibling: "stepsibling", spouse: "siblinginlaw", child: "nephew", grandparent: "grandparent", uncle: "uncle", cousin: "cousin" },
  parent: { spouse: "parent", child: "sibling", stepchild: "stepsibling", parent: "grandparent", sibling: "uncle" },
  stepparent: { child: "stepsibling" },
  child: { sibling: "child", spouse: "childinlaw", child: "grandchild" },
  spouse: { child: "child", parent: "parentinlaw", sibling: "siblinginlaw", nephew: "nephew" },
  uncle: { spouse: "uncle", child: "cousin" },
  stepchild: { sibling: "stepchild" },
  grandparent: { spouse: "grandparent" },
  grandchild: { sibling: "grandchild" },
  nephew: { sibling: "nephew" },
  cousin: { sibling: "cousin" },
};
const CLOSE: readonly Kind[] = ["parent", "child", "sibling"];

/** Everyone's to you, and between other people only parents, children and brothers and sisters: nobody needs their brother's wife's in-laws. */
export function guesses(people: readonly Person[]): Guess[] {
  const byId = new Map(people.map(p => [p.id, p])), ties = new Map<string, Map<string, Kind>>();
  const tie = (a: string, b: string, kind: Kind) => ties.set(a, (ties.get(a) ?? new Map<string, Kind>()).set(b, kind));
  for (const p of people) {
    for (const r of p.relations) if (byId.has(r.id)) tie(p.id, r.id, r.kind);
    if (p.toYou) { tie(YOU, p.id, p.toYou); tie(p.id, YOU, backOf(p.toYou)); }
  }
  const gender = (id: string): Gender => byId.get(id)?.gender ?? "";
  /** Has a father already, when `parent` is a man. */
  const hasAnother = (child: string, parent: string) => [...(ties.get(child) ?? [])].some(([id, kind]) => kind === "parent" && id !== parent && !!gender(id) && gender(id) === gender(parent));
  const isApart = (a: string, b: string) => !!byId.get(b)?.apart.includes(a || "you") || !!byId.get(a)?.apart.includes(b);
  const found = new Map<string, Guess>();
  for (const [of, known] of ties) for (const [via, first] of known) for (const [who, second] of ties.get(via) ?? []) {
    let kind = MEANS[first]?.[second], or: Kind | undefined;
    if (!kind || who === YOU || who === of || isApart(of, who)) continue;
    const now = known.get(who);
    if (now && !(now === "inlaw" && kind.endsWith("inlaw"))) continue;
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

/** The ones about somebody, said from their side: "Aaron's mother", not "Julia's son". */
export function about(all: readonly Guess[], ids: readonly string[]): Guess[] {
  return all.filter(g => [g.of, g.who, g.via].some(id => !!id && ids.includes(id)))
    .map(g => g.of !== YOU && g.who === ids[0] ? { ...g, of: g.who, who: g.of, kind: backOf(g.kind), ...(g.or ? { or: backOf(g.or) } : {}) } : g)
    .sort((a, b) => Number(!!a.or) - Number(!!b.or) || Number(a.of !== YOU) - Number(b.of !== YOU));
}
export const keyOf = (g: Guess) => [g.of, g.who].sort().join(" ");
