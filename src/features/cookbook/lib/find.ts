import { KINDS, makerOf, sift, type Kind, type Recipe, type Sort } from "./recipe";
import { groupOf, MORE, sectionFor, sectionsOf } from "./sections";

/** Narrowing down, one question at a time: meat, then mains, then chicken. Any of them can be left open, and in any order. */
export interface By { kind: Kind | null; section: string | null; group: string | null; sort: Sort }
export const EVERYTHING: By = { kind: null, section: null, group: null, sort: "newest" };
/** What fits all of it. */
export function narrow(recipes: readonly Recipe[], by: By): Recipe[] {
  const left = sift(recipes, by), section = by.section ? sectionsOf(left).find(s => s.id === by.section) : null;
  return !by.section ? left : (by.group ? section?.groups.find(g => g.name === by.group) : section)?.dishes ?? [];
}
/** What there is to pick from, given what is picked. A group there are none of anymore, such as chicken after picking dairy, counts as not picked. */
export function choices(recipes: readonly Recipe[], by: By) {
  const sections = sectionsOf(sift(recipes, by)), groups = sections.find(s => s.id === by.section)?.groups ?? [];
  return { sections, groups: groups.length > 1 ? groups : [], by: { ...by, group: groups.some(g => g.name === by.group) ? by.group : null } };
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’']/g, "").toLowerCase();
/** The same thing by another name. */
const SAME: Record<string, string> = { fleishig: "meat", fleishigs: "meat", fleishik: "meat", milchig: "dairy", milchigs: "dairy", milchik: "dairy", parve: "pareve", parev: "pareve", starters: "appetizers", starter: "appetizers", supper: "mains", dinner: "mains", vegetarian: "meatless" };
/** How many letters apart. Two that traded places are one mistake. */
function apart(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i && j ? 0 : i + j));
  for (let i = 1; i <= a.length; i += 1) for (let j = 1; j <= b.length; j += 1) {
    d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
  }
  return d[a.length]![b.length]!;
}
type Fits = (wanted: string, word: string) => boolean;
/** Each is only tried when the one before found nothing: the word itself, so "egg" isn't eggplant, then how it starts, a part of it ("berry"), then how it might be spelled. */
const one = (word: string) => word.replace(/(?<=[sxzo]|ch|sh)es$|(?<=[^s])s$/, "");
const WAYS: readonly Fits[] = [
  (wanted, word) => one(word) === one(wanted),
  (wanted, word) => word.startsWith(wanted),
  (wanted, word) => word.includes(wanted),
  (wanted, word) => wanted.length > 3 && apart(wanted, word) <= (wanted.length > 6 ? 2 : 1),
];
/** Every word has to be somewhere in the dish. Its name counts most, then what sort of dish it is, then what goes in it: "egg" means egg salad before every cake with two eggs. */
export function search(recipes: readonly Recipe[], words: string): Recipe[] {
  const wordsOf = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean), wanted = wordsOf(words).map(w => SAME[w] ?? w);
  if (!wanted.length) return [...recipes];
  const dishes = recipes.map(recipe => {
    const group = groupOf(recipe), title = wordsOf(recipe.title);
    const sort = [...title, ...wordsOf([recipe.course, sectionFor(recipe.course).name, group === MORE ? "" : group ?? "", KINDS[recipe.kind], recipe.from === "you" ? "" : makerOf(recipe)].join(" "))];
    return { recipe, parts: [title, sort, [...sort, ...recipe.ingredients.flatMap(wordsOf)]] };
  });
  for (const fits of WAYS) {
    const placed = dishes.map(d => ({ recipe: d.recipe, at: d.parts.findIndex(part => wanted.every(w => part.some(word => fits(w, word)))) })).filter(d => d.at >= 0);
    if (placed.length) return placed.sort((a, b) => a.at - b.at).map(d => d.recipe);
  }
  return [];
}
