import { readIngredient } from "./ingredient";
import type { Course, Kind } from "./recipe";

// Only the obvious things. The app reads words and can't know what is in the pot, so choices that can't work aren't
// offered, and ingredients only get a remark. A rav hasn't been over this list yet.

/** What each dish can be. Bread stays pareve, and nobody makes a meat cake. The ones left out can be anything. */
const ALLOWED: Partial<Record<Course, readonly Kind[]>> = {
  Challah: ["pareve"], Fish: ["pareve", "dairy"], Cholent: ["meat", "pareve"],
  Dessert: ["pareve", "dairy"], Cake: ["pareve", "dairy"], Bagels: ["pareve", "dairy"], Juice: ["pareve", "dairy"],
};
export const kindsFor = (course: Course): readonly Kind[] => ALLOWED[course] ?? ["meat", "dairy", "pareve"];
/** Pareve always works, so that is what it goes back to. */
export const fitKind = (course: Course, kind: Kind): Kind => kindsFor(course).includes(kind) ? kind : "pareve";

type Food = "meat" | "dairy" | "fish";
const WORDS: Record<Food, RegExp> = {
  meat: /\b(chicken|beef|brisket|flanken|lamb|veal|turkey|duck|pastrami|salami|steaks?|meatballs?|hot dogs?|short ribs|spare ribs|rib roast|rib ?eye|schmaltz|meat)\b/i,
  dairy: /\b(butter|buttermilk|milk|cream|cheese|cheddar|mozzarella|parmesan|feta|ricotta|gouda|yogurt|yoghurt|ghee|half and half)\b/i,
  fish: /\b(salmon|tuna|cod|tilapia|flounder|halibut|sea bass|gefilte|herring|lox|sardines?|anchov(?:y|ies)|trout|carp|whitefish|fish)\b/i,
};
/** Things with one of those words in the name that aren't that. "Butter or oil" could be either, so it says nothing. */
const NOT: Record<Food, RegExp> = {
  meat: /\b(vegan|vegetarian|veggie|meatless|mock|imitation|impossible|beyond|plant|pareve|parve|sauce|seasoning|spices?|rub|powder|bouillon|consomm[eé]|flavou?r(?:ed)?|soup mix|eggs?|or)\b/i,
  dairy: /\b(oat|almond|soy|coconut|rice|cashew|hemp|peanut|nut|sunflower|seed|apple|cocoa|cookie|tofu|vegan|plant|pareve|parve|non-?dairy|dairy[- ]free|tartar|beans?|lettuce|soda|creamed|cream of|or)\b/i,
  fish: /\b(vegan|mock|imitation|swedish|or)\b/i,
};
export function foodsIn(ingredients: readonly string[]): Partial<Record<Food, string>> {
  const found: Partial<Record<Food, string>> = {};
  for (const text of ingredients) {
    const item = readIngredient(text).item.replace(NOT_STEAK, words => words.split(/\s+/)[0]!);
    for (const food of ["meat", "dairy", "fish"] as const) {
      const word = NOT[food].test(item) ? undefined : WORDS[food].exec(item)?.[1];
      if (word) found[food] ??= word.toLowerCase();
    }
  }
  return found;
}
/** "Tuna steak" and "cauliflower steak" aren't meat. */
const NOT_STEAK = /\b(?:tuna|salmon|cod|halibut|swordfish|fish|cauliflower|cabbage|mushroom|portobello|eggplant)\s+(?:steaks?|meatballs?)\b/gi;
const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

/** Someone just wrote the first meat or dairy thing in a pareve dish, so it isn't pareve anymore. */
export function turnedInto(course: Course, kind: Kind, before: readonly string[], after: readonly string[]): { kind: Kind; why: string } | null {
  if (kind !== "pareve") return null;
  const was = foodsIn(before), now = foodsIn(after);
  if (now.meat && now.dairy) return null;
  const food = now.meat && !was.meat ? "meat" : now.dairy && !was.dairy ? "dairy" : null;
  if (!food || !kindsFor(course).includes(food) || (food === "meat" && now.fish)) return null;
  return { kind: food, why: `${capital(now[food]!)} makes this a ${food} dish.` };
}

const IN: Partial<Record<Course, string>> = { Challah: "challah", Fish: "a fish dish", Cholent: "cholent", Dessert: "a dessert", Cake: "a cake", Bagels: "bagels", Juice: "a drink" };
/** What looks wrong, if anything does. One thing at a time, the worst first. The name counts for things that don't go together: "Meat fish". */
export function concern(course: Course, kind: Kind, ingredients: readonly string[], title = ""): string | null {
  const { meat, dairy } = foodsIn(ingredients), all = foodsIn([...ingredients, title]);
  if (all.meat && all.dairy) return `${capital(all.meat)} and ${all.dairy} can’t go in one dish.`;
  if (all.meat && (all.fish || course === "Fish")) return `${capital(all.meat)} and fish aren’t cooked together.`;
  if (all.fish && kind === "meat") return `${capital(all.fish)} can’t go in a meat dish.`;
  for (const [food, word] of [["meat", meat], ["dairy", dairy]] as const) {
    if (!word || kind === food) continue;
    if (!kindsFor(course).includes(food)) return `${capital(word)} is ${food}, so it doesn’t go in ${IN[course]}.`;
    return kind === "pareve" ? `${capital(word)} is ${food}, but this says pareve.` : `${capital(word)} is ${food}, and this is a ${kind} dish.`;
  }
  return null;
}
