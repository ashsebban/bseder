import { z } from "zod";
import { dishesOf } from "../../shopping/lib/combine";
import { mealIn, withMeal, type ShabbosPlan, type ShoppingItem } from "../../shabbos/lib/plan";
import type { SeenBy } from "./books";
import { isSameItem, sameKey, scale } from "./ingredient";

/** What a recipe is for, in the order a menu goes. The same words the Shabbos menu uses. */
export const COURSES = ["Challah", "Fish", "Soup", "Dips", "Salads", "Main", "Cholent", "Sides", "Dessert", "Cake", "Bagels", "Eggs", "Juice", "Other"] as const;
export type Course = typeof COURSES[number];
/** In a sentence: "Meat soup for 8". */
export const COURSE_WORDS: Record<Course, string> = { Challah: "challah", Fish: "fish", Soup: "soup", Dips: "dip or appetizer", Salads: "salad", Main: "main dish", Cholent: "cholent", Sides: "side dish", Dessert: "dessert", Cake: "cake", Bagels: "bagels", Eggs: "breakfast", Juice: "drink", Other: "dish" };
export const KINDS = { meat: "Meat", dairy: "Dairy", pareve: "Pareve" } as const;
export type Kind = keyof typeof KINDS;

const line = (max: number) => z.string().trim().min(1).max(max);
export const recipeSchema = z.object({
  title: line(80),
  course: z.enum(COURSES),
  kind: z.enum(["meat", "dairy", "pareve"]),
  serves: z.number().int().min(1).max(100).nullable(),
  minutes: z.number().int().min(1).max(2880).nullable(),
  ingredients: z.array(line(120)).min(1).max(60),
  steps: z.array(line(1000)).min(1).max(40),
  note: z.string().trim().max(1000),
});
export type RecipeData = z.infer<typeof recipeSchema>;
/** `from`: "you", "sample" for one of Beseder's, or the name of someone sharing the Shabbos plan. */
export interface Recipe extends RecipeData { id: string; from: string; seenBy: SeenBy; /** How many people starred it. */ stars: number; /** This person did. */ starred: boolean; /** The recipe theirs started from, while they can still see it. */ basedOn?: { id: string; title: string; from: string } }
export const makerOf = (r: Pick<Recipe, "from">) => r.from === "you" ? "You" : r.from === "sample" ? "Beseder" : r.from;

/** One per line, however it was pasted: blank lines, bullets, tick boxes and step numbers go, amounts like "2 eggs" stay. */
export const linesOf = (text: string, isSteps = false) => text.split(/\r?\n/)
  .map(l => l.replace(/^\s*(?:[-•*▢☐]\s*)+/, "").replace(isSteps ? /^\s*(?:step\s*)?\d{1,2}\s*[.):]\s+/i : /^\s+/, "").trim()).filter(Boolean);

export function timeText(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(" ");
}
/** "Meat soup for 8, ready in 2 hr 30 min" */
export const aboutText = (r: RecipeData) => `${KINDS[r.kind]} ${COURSE_WORDS[r.course]}${r.serves ? ` for ${r.serves}` : ""}${r.minutes ? `, ready in ${timeText(r.minutes)}` : ""}`;
export function recipeText(r: RecipeData): string {
  const facts = [KINDS[r.kind], r.serves && `serves ${r.serves}`, r.minutes && timeText(r.minutes)].filter(Boolean).join(" · ");
  return [r.title, facts, "", ...r.ingredients.map(i => "• " + i), "", ...r.steps.map((s, i) => `${i + 1}. ${s}`), ...(r.note ? ["", r.note] : [])].join("\n");
}
/** Dishes with the words in their name come first: "egg" means egg salad before every cake with two eggs. */
export function search(recipes: readonly Recipe[], words: string): Recipe[] {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  if (!wanted.length) return [...recipes];
  const has = (texts: readonly string[]) => wanted.every(w => texts.some(t => t.toLowerCase().includes(w)));
  const found = recipes.filter(r => has([r.title, r.course, KINDS[r.kind], ...(r.from === "you" ? [] : [makerOf(r)]), ...r.ingredients]));
  return [...found.filter(r => has([r.title])), ...found.filter(r => !has([r.title]))];
}
/** What is showing in a list of dishes. */
export interface Filters { course: Course | null; kind: Kind | null; sort: Sort }
export const SORTS = { newest: "Newest", name: "A to Z", stars: "Most stars", quick: "Quickest" } as const;
export type Sort = keyof typeof SORTS;
export const EVERYTHING: Filters = { course: null, kind: null, sort: "newest" };
/** "newest" is the order they come in. Ones that don't say how long they take aren't the quickest. */
export function sift(recipes: readonly Recipe[], { course, kind, sort }: Filters): Recipe[] {
  const kept = recipes.filter(r => (!course || r.course === course) && (!kind || r.kind === kind));
  if (sort === "name") return kept.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  if (sort === "stars") return kept.sort((a, b) => b.stars - a.stars);
  if (sort === "quick") return kept.sort((a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || 0);
  return kept;
}
/** How many recipes one person can keep. The page loads all of them at once. */
export const MAX_RECIPES = 500;

/** Things most kitchens have, so they start as not needed. */
export const isStaple = (ingredient: string) => /^[^,(]*\b(salt|pepper|water|oil|sugar|flour|baking (powder|soda)|cinnamon|paprika|vanilla( extract)?)\b/i.test(ingredient) && !/\b(bell|red|green|yellow|chili|sweet) peppers?\b|\bpeppers\b/i.test(ingredient);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** For more or fewer people. `times` is 1 for as it was written. */
export const scaled = <T extends Pick<Recipe, "serves" | "ingredients">>(r: T, times: number): T => times === 1 ? r : { ...r, serves: r.serves && Math.max(1, Math.round(r.serves * times)), ingredients: r.ingredients.map(i => scale(i, times)) };
/** Another dish's carrots don't count: both dishes need theirs, and the list adds them up. */
/** This dish's carrots count whatever the amount, since it can be made for more people. Unless it has them twice: then each line is its own. */
const isFor = (item: ShoppingItem, recipeId: string, ingredient: string, all: readonly string[]) => !item.done && (!item.recipe ? same(item.text, ingredient)
  : dishesOf(item).some(d => d.id === recipeId) && (same(item.text, ingredient) || isSameItem(item.text, ingredient) && (!!item.also || all.filter(i => isSameItem(i, ingredient)).length < 2)));
/** `all` is everything in the recipe. */
export const onList = (list: ShabbosPlan, recipeId: string, ingredient: string, all: readonly string[]) => list.shopping.find(i => isFor(i, recipeId, ingredient, all));
/** Each one says which recipe it's for. The recipe's things that were already on the list say so from now on too. */
export function addToShopping(list: ShabbosPlan, { id, title, ingredients }: Pick<Recipe, "id" | "title" | "ingredients">, toBuy: readonly string[], newId: () => string): ShabbosPlan {
  const recipe = { id, title };
  const kept = list.shopping.map(i => !i.recipe && ingredients.some(x => isFor(i, id, x, ingredients)) ? { ...i, recipe } : i);
  const missing = toBuy.filter(i => !onList(list, id, i, ingredients));
  // At the same store as the ones it goes with, so they stay one line.
  const storeOf = (text: string) => list.shopping.find(i => !i.done && i.store && sameKey(i.text) === sameKey(text))?.store;
  return { ...list, shopping: [...kept, ...missing.map(text => { const store = storeOf(text); return { id: newId(), text, done: false, recipe, ...(store ? { store } : {}) }; })].slice(0, 150) };
}
/** Puts it on a meal's menu, under its course. A meal has it once. */
export function addToMeal(plan: ShabbosPlan, mealId: string, recipe: Pick<Recipe, "id" | "title" | "course">, newId: () => string): ShabbosPlan {
  const meal = mealIn(plan, mealId);
  if (meal.dishes.some(d => d.recipe === recipe.id) || meal.dishes.length >= 40) return plan;
  return withMeal(plan, { ...meal, dishes: [...meal.dishes, { id: newId(), text: recipe.title, done: false, recipe: recipe.id, ...(recipe.course === "Other" ? {} : { course: recipe.course }) }] });
}
/** The first recipe already on the meal that this one can't be eaten with. Only knows about dishes that came from recipes. */
export function clash(plan: ShabbosPlan, mealId: string, recipe: Recipe, all: readonly Recipe[]): Recipe | undefined {
  if (recipe.kind === "pareve") return undefined;
  const other = recipe.kind === "meat" ? "dairy" : "meat";
  return mealIn(plan, mealId).dishes.flatMap(d => all.filter(r => r.id === d.recipe)).find(r => r.kind === other);
}
