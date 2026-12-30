/**
 * An ingredient is saved as the words people read, such as "1 1/2 cups flour". This splits them into an amount, a
 * measurement and an item for the recipe form, and adds them up for the shopping list.
 */
interface Unit { /** For more than one. Short ones, such as tsp, stay the same. */ many?: string; /** In the recipe form's list. */ label: string; also: string; group: "Spoons and cups" | "Weight and liters" | "By the piece"; /** Units that turn into each other, and how many of the smallest it is. */ family?: "spoons" | "ounces" | "grams" | "liters"; size?: number }
export const UNITS = {
  tsp: { label: "teaspoon (tsp)", also: "teaspoons?|tsps?", group: "Spoons and cups", family: "spoons", size: 1 },
  tbsp: { label: "tablespoon (tbsp)", also: "tablespoons?|tbsps?|tbs", group: "Spoons and cups", family: "spoons", size: 3 },
  cup: { many: "cups", label: "cup", also: "cups?", group: "Spoons and cups", family: "spoons", size: 48 },
  oz: { label: "ounce (oz)", also: "ounces?|oz", group: "Weight and liters", family: "ounces", size: 1 },
  lb: { label: "pound (lb)", also: "pounds?|lbs?", group: "Weight and liters", family: "ounces", size: 16 },
  g: { label: "gram (g)", also: "grams?|g", group: "Weight and liters", family: "grams", size: 1 },
  kg: { label: "kilogram (kg)", also: "kilograms?|kilos?|kgs?", group: "Weight and liters", family: "grams", size: 1000 },
  ml: { label: "milliliter (ml)", also: "milliliters?|millilitres?|ml", group: "Weight and liters", family: "liters", size: 1 },
  liter: { many: "liters", label: "liter", also: "liters?|litres?|l", group: "Weight and liters", family: "liters", size: 1000 },
  bag: { many: "bags", label: "bag", also: "bags?", group: "By the piece" },
  bunch: { many: "bunches", label: "bunch", also: "bunch(?:es)?", group: "By the piece" },
  can: { many: "cans", label: "can", also: "cans?", group: "By the piece" },
  clove: { many: "cloves", label: "clove", also: "cloves?", group: "By the piece" },
  head: { many: "heads", label: "head", also: "heads?", group: "By the piece" },
  jar: { many: "jars", label: "jar", also: "jars?", group: "By the piece" },
  package: { many: "packages", label: "package", also: "packages?|pkgs?|packets?", group: "By the piece" },
  pinch: { many: "pinches", label: "pinch", also: "pinch(?:es)?", group: "By the piece" },
  slice: { many: "slices", label: "slice", also: "slices?", group: "By the piece" },
  stalk: { many: "stalks", label: "stalk", also: "stalks?", group: "By the piece" },
  stick: { many: "sticks", label: "stick", also: "sticks?", group: "By the piece" },
} as const satisfies Record<string, Unit>;
export type UnitId = keyof typeof UNITS;
export const UNIT_IDS = Object.keys(UNITS) as UnitId[];
const unit = (id: UnitId): Unit => UNITS[id];

export interface Ingredient { /** As typed: "2", "1 1/2" or "2-3". Empty: none. */ amount: string; unit: UnitId | ""; item: string }

const GLYPHS: Record<string, string> = { "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8" };
const plain = (text: string) => text.replace(/(\d)?\s*([¼½¾⅓⅔⅛])/g, (_, whole: string | undefined, glyph: string) => (whole ? whole + " " : "") + GLYPHS[glyph]);
const NUMBER = String.raw`(?:\d+\s+\d+/\d+|\d+/\d+|\d*\.\d+|\d+)`;
const AMOUNT = new RegExp(`^(${NUMBER}(?:\\s*(?:-|–|to)\\s*${NUMBER})?)(?=\\s|[a-z]|$)`, "i");
const UNIT = new RegExp(`^(?:${UNIT_IDS.map(id => `(?<${id}>${unit(id).also})`).join("|")})\\.?(?=\\s|$)`, "i");

function numberOf(text: string): number {
  return text.trim().split(/\s+/).reduce((sum, part) => {
    const [top, bottom] = part.split("/").map(Number) as [number, number?];
    return sum + (bottom === undefined ? top : top / bottom);
  }, 0);
}
/** For "2-3" it is 3: better one carrot too many. Null when it isn't a number, or is nothing. */
export function amountOf(amount: string): number | null {
  const text = plain(amount.trim()), found = AMOUNT.exec(text)?.[1];
  if (!found || found.length !== text.length) return null;
  const most = Math.max(...found.split(/-|–|to/i).map(numberOf));
  return Number.isFinite(most) && most > 0 ? most : null;
}

export function readIngredient(text: string): Ingredient {
  const words = plain(text.trim()), amount = AMOUNT.exec(words)?.[1] ?? "", rest = words.slice(amount.length);
  // "500g flour" and "3 carrots", but not "7up".
  if (!amount || amountOf(amount) === null || (/^\S/.test(rest) && !UNIT.test(rest))) return { amount: "", unit: "", item: text.trim() };
  const after = rest.trim(), found = UNIT.exec(after), item = found ? after.slice(found[0].length).trim().replace(/^of\s+/i, "") : after;
  const id = found && UNIT_IDS.find(u => found.groups?.[u]);
  return id && item ? { amount, unit: id, item } : { amount, unit: "", item: after };
}
const unitText = (id: UnitId, count: number) => count > 1 ? unit(id).many ?? id : id;
export const writeIngredient = ({ amount, unit: id, item }: Ingredient) => [amount.trim(), id && unitText(id, amountOf(amount) ?? 1), item.trim()].filter(Boolean).join(" ").replace(/\s+/g, " ");

export const unitName = ({ amount, unit: id }: Ingredient) => id && unitText(id, amountOf(amount) ?? 1);
/** The amount as a cookbook prints it: "1½ cups". */
export const amountText = (i: Ingredient) => [i.amount.trim().replace(/(\d+\s+)?(\d\/\d)(?!\d)/g, (all, whole: string | undefined, part: string) => {
  const glyph = Object.keys(GLYPHS).find(g => GLYPHS[g] === part);
  return glyph ? (whole?.trim() ?? "") + glyph : all;
}), unitName(i)].filter(Boolean).join(" ");

// What it is, however it was written: "2 large onions, diced" and "1 onion" are both onion.
const PREP = /,\s*(?:(?:finely|thinly|roughly|coarsely|lightly|freshly|well)\s+)?(?:beaten|chopped|crushed|cubed|cut|diced|divided|drained|grated|halved|mashed|melted|minced|peeled|quartered|rinsed|shredded|sliced|softened|trimmed|washed)\b.*$/i;
const bare = (item: string) => item.replace(PREP, "").trim();
const ODD: Record<string, string> = { leaves: "leaf", loaves: "loaf", halves: "half" };
const single = (word: string) => ODD[word] ?? (/ies?$/.test(word) ? word.replace(/ies?$/, "y") : /(?:o|s|x|ch|sh)es$/.test(word) ? word.slice(0, -2) : /[^s]s$/.test(word) ? word.slice(0, -1) : word);
const nameKey = (item: string) => bare(item).toLowerCase().split(/\s+/).filter(w => !["large", "medium", "small", "fresh"].includes(w)).map(w => w.replace(/^(\w+)(\W*)$/, (_, word: string, end: string) => single(word) + end)).join(" ");
function plural(item: string): string {
  const [, name = "", rest = ""] = /^([^,(]*[^,(\s])(.*)$/.exec(item) ?? [];
  if (!name || nameKey(name) !== name.toLowerCase().replace(/\b(?:large|medium|small|fresh)\s+/g, "")) return item; // already is
  const more = Object.entries(ODD).find(([, one]) => name.toLowerCase().endsWith(one));
  const many = more ? name.slice(0, -more[1].length) + more[0] : /[^aeiou]y$/i.test(name) ? name.slice(0, -1) + "ies" : /(?:s|x|ch|sh|tomato|potato)$/i.test(name) ? name + "es" : name + "s";
  return many + rest;
}

interface Part { key: string; name: string; count: number | null; unit: UnitId | "" }
function partOf(text: string): Part {
  const { amount, unit: id, item } = readIngredient(text), count = amountOf(amount);
  // "4 garlic cloves" is 4 cloves of garlic.
  const [, before, last] = /^(.+?)\s+(cloves?|stalks?)$/i.exec(bare(item)) ?? [];
  const found = !id && count !== null && before && last ? { unit: single(last.toLowerCase()) as UnitId, item: before } : { unit: id, item };
  return { key: nameKey(found.item), name: found.item, count, unit: found.unit };
}
/** The same for two ingredients that can go on one line. An amount and no amount don't mix: "4 carrots" and "carrots" can't be added. */
export function sameKey(text: string): string {
  const part = partOf(text);
  return (part.count === null ? "some " : "") + part.key;
}
export const isSameItem = (a: string, b: string) => partOf(a).key === partOf(b).key;

const EASY = [1, 2, 3, 4];
const isEasy = (n: number) => EASY.some(d => Math.abs(n * d - Math.round(n * d)) < 0.001);
function numberText(n: number): string {
  const whole = Math.floor(n + 0.001), left = n - whole;
  for (const d of [2, 3, 4, 8]) {
    const top = Math.round(left * d);
    if (top > 0 && Math.abs(left * d - top) < 0.001) return `${whole || ""} ${top}/${d}`.trim();
  }
  return String(Number((left < 0.001 ? whole : n).toFixed(2)));
}
/** In the biggest measurement anyone used, unless a smaller one is neater. Rounded up a little when neither is. */
function total(parts: readonly Part[]): { count: number; unit: UnitId | "" } {
  const used = [...new Set(parts.map(p => p.unit))].sort((a, b) => (b && unit(b).size || 0) - (a && unit(a).size || 0));
  const sizeOf = (id: UnitId | "") => id && unit(id).size || 1;
  const sum = parts.reduce((n, p) => n + p.count! * sizeOf(p.unit), 0), biggest = used[0]!;
  const metric = biggest && ["grams", "liters"].includes(unit(biggest).family ?? "");
  const neat = used.find((id, i) => isEasy(sum / sizeOf(id)) && (i === 0 || sum / sizeOf(id) <= 12));
  if (neat !== undefined) return { count: sum / sizeOf(neat), unit: neat };
  const count = sum / sizeOf(biggest);
  return { count: metric ? count : Math.ceil(count * 8 - 0.001) / 8, unit: biggest };
}
/** One line for ingredients with the same key: "4 carrots" and "6 carrots" are "10 carrots". What can't be added is listed: "2 onions + 1 cup". */
export function addUp(texts: readonly string[]): string {
  const parts = texts.map(partOf), [first] = parts;
  if (!first || texts.length === 1) return texts[0] ?? "";
  const names = [...new Set(parts.map(p => bare(p.name)))].sort((a, b) => a.length - b.length || parts.findIndex(p => bare(p.name) === a) - parts.findIndex(p => bare(p.name) === b));
  if (first.count === null) return names[0]!;
  const families = new Map<string, Part[]>();
  for (const p of parts) { const f = p.unit && (unit(p.unit).family ?? p.unit); families.set(f, [...families.get(f) ?? [], p]); }
  const plainCount = families.get("");
  families.delete("");
  const measured = [...families.values()].map(total).map(t => `${numberText(t.count)} ${t.unit && unitText(t.unit, t.count)}`).join(" + ");
  if (!plainCount) return `${measured} ${names[0]}`;
  const { count } = total(plainCount), name = names.find(n => plainCount.some(p => bare(p.name) === n))!;
  return [`${numberText(count)} ${count > 1 ? plural(name) : name}`, measured].filter(Boolean).join(" + ");
}
