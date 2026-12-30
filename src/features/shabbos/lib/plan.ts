import { z } from "zod";
import { combine } from "../../shopping/lib/combine";
import { isSameItem } from "../../cookbook/lib/ingredient";

const id = z.string().min(1).max(64);
const text = z.string().trim().min(1).max(120);
const item = z.object({ id, text, done: z.boolean() });
const dish = item.extend({ /** The course it is for, e.g. "Soup". Left out: anything else. */ course: z.string().trim().min(1).max(20).optional(), /** The recipe it came from. */ recipe: id.optional() });
const store = z.string().trim().min(1).max(40);
const recipeName = z.object({ id, title: text });
const shoppingItem = item.extend({ /** The store to get it at. Left out: anywhere. */ store: store.optional(), /** The recipe it is for, and that recipe's name. */ recipe: recipeName.optional(), /** The other recipes it is for, once someone rewrote a line that was for a few. */ also: z.array(recipeName).max(20).optional() });
export const planSchema = z.object({
  meals: z.array(z.object({
    /** From mealsFor below, e.g. "night-0". */
    id: z.string().regex(/^[a-z]+-\d{1,2}$/),
    /** Whose house it is at, when they are eating out. Left out: at home. */
    host: z.object({ id, name: text }).optional(),
    guests: z.array(z.object({ id, name: text, /** How many more come with them, such as children. */ others: z.number().int().min(1).max(30).optional() })).max(60),
    dishes: z.array(dish).max(40),
  })).max(20),
  shopping: z.array(shoppingItem).max(150),
  /** Getting ready. The list carries over from the last plan, and its ticks belong to this one. */
  todo: z.array(item).max(60).optional(),
  /** The stores this family uses. Left out until one is added or removed here; the last list is used until then. */
  stores: z.array(store).max(20).optional(),
  /** Bought before, latest first, to add again with a tap. */
  bought: z.array(z.object({ text, store: store.optional() })).max(60).optional(),
});
/** The shopping list is one running list, saved like a plan but under this name instead of a day. Its meals are empty. */
export const SHOPPING = "shopping";
export type ShabbosPlan = z.infer<typeof planSchema>;
export type PlanItem = z.infer<typeof item>;
export type Dish = z.infer<typeof dish>;
export type ShoppingItem = z.infer<typeof shoppingItem>;
export type PlanMeal = ShabbosPlan["meals"][number];

export const EMPTY_PLAN: ShabbosPlan = { meals: [], shopping: [] };
export const isPlanKey = (value: unknown): value is string => value === SHOPPING || typeof value === "string" && /^20\d\d-[01]\d-[0-3]\d$/.test(value);

export type Invited = PlanMeal["guests"][number];
/** "Sam Gold’s", for whose house it is. */
export const theirs = (name: string) => name + (/s$/i.test(name) ? "’" : "’s");
/** Everyone coming, with the ones who have no name on the list. */
export const headcount = (guests: readonly Pick<Invited, "others">[]) => guests.reduce((sum, g) => sum + 1 + (g.others ?? 0), 0);

export interface Meal { id: string; label: string; /** What is served, in order. */ courses: string[] }
const NIGHT = ["Challah", "Fish", "Soup", "Main", "Sides", "Dessert"];
const DAY = ["Challah", "Salads", "Cholent", "Main", "Sides", "Dessert"];

/** The meals from the first day to the last, by day of the week. Yom Kippur has one before and one after. */
export function mealsFor(firstDay: Date, lastDay: Date, isYomKippur: boolean): Meal[] {
  if (isYomKippur) return [
    { id: "before-0", label: "Before the fast", courses: ["Challah", "Soup", "Main", "Sides"] },
    { id: "after-0", label: "Break fast", courses: ["Juice", "Bagels", "Eggs", "Salads", "Cake"] },
  ];
  const meals: Meal[] = [];
  const name = (day: Date) => day.getDay() === 6 ? "Shabbos" : day.toLocaleDateString("en-US", { weekday: "long" });
  const day = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate(), 12);
  const last = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate(), 12);
  for (let i = 0; day <= last && i < 5; i += 1, day.setDate(day.getDate() + 1)) {
    const eve = new Date(day);
    eve.setDate(eve.getDate() - 1);
    meals.push({ id: `night-${i}`, label: `${name(eve)} night`, courses: NIGHT }, { id: `day-${i}`, label: `${name(day)} lunch`, courses: DAY });
    if (day.getDay() === 6) meals.push({ id: `third-${i}`, label: "Seudah shlishis", courses: ["Challah", "Fish", "Salads", "Cake"] });
  }
  return meals;
}

export function mealIn(plan: ShabbosPlan, id: string): PlanMeal {
  return plan.meals.find(m => m.id === id) ?? { id, guests: [], dishes: [] };
}
export function withMeal(plan: ShabbosPlan, meal: PlanMeal): ShabbosPlan {
  return { ...plan, meals: plan.meals.some(m => m.id === meal.id) ? plan.meals.map(m => m.id === meal.id ? meal : m) : [...plan.meals, meal] };
}
/** Last time's dishes, unticked, added to what is there. Guests change, so they aren't copied. */
export function copyFrom(previous: ShabbosPlan, current: ShabbosPlan, meals: readonly Meal[], newId: () => string): ShabbosPlan {
  const fresh = (from: Dish[], to: Dish[]) => {
    const have = new Set(to.map(i => i.text.toLowerCase()));
    return [...to, ...from.filter(i => !have.has(i.text.toLowerCase())).map(i => ({ id: newId(), text: i.text, done: false, ...(i.course ? { course: i.course } : {}), ...(i.recipe ? { recipe: i.recipe } : {}) }))];
  };
  let next = current;
  for (const { id } of meals) {
    const now = mealIn(current, id);
    const dishes = fresh(mealIn(previous, id).dishes, now.dishes).slice(0, 40);
    if (dishes.length) next = withMeal(next, { ...now, dishes });
  }
  return next;
}
/** A meal's dishes under their courses, then the rest. Before dishes had courses, the course's own name was the dish. */
export function byCourse(dishes: readonly Dish[], courses: readonly string[]): { course?: string; dishes: Dish[] }[] {
  const of = (d: Dish) => courses.find(c => c.toLowerCase() === (d.course ?? d.text).toLowerCase());
  return [...courses, undefined].map(course => ({ course, dishes: dishes.filter(d => of(d) === course) }));
}
export const hasFood = (plan: ShabbosPlan) => plan.meals.some(m => m.dishes.length > 0);

/** Puts something back where it was. */
export const putBack = <T extends { id: string }>(items: readonly T[], item: T, at: number): T[] => items.some(i => i.id === item.id) ? [...items] : [...items.slice(0, at), item, ...items.slice(at)];

/** The stores to offer: this plan's own list, or the last one used. */
export const storesFor = (plan: ShabbosPlan, last: readonly string[]) => plan.stores ?? [...last];
export function addStore(plan: ShabbosPlan, last: readonly string[], name: string): ShabbosPlan {
  const stores = storesFor(plan, last);
  return stores.some(s => s.toLowerCase() === name.toLowerCase()) ? plan : { ...plan, stores: [...stores, name].slice(0, 20) };
}
/** Its items stay on the list, for anywhere. */
export function removeStore(plan: ShabbosPlan, last: readonly string[], name: string): ShabbosPlan {
  return { ...plan, stores: storesFor(plan, last).filter(s => s !== name), shopping: plan.shopping.map(i => i.store === name ? { ...i, store: undefined } : i) };
}
/** Still to buy, store by store, with things for anywhere first. */
export function byStore(items: readonly ShoppingItem[], stores: readonly string[]): { store?: string; items: ShoppingItem[] }[] {
  const left = items.filter(i => !i.done);
  return [undefined, ...stores]
    .map(store => ({ store, items: left.filter(i => (i.store && stores.includes(i.store) ? i.store : undefined) === store) }))
    .filter(group => group.items.length > 0);
}
/** The list as a message to send. */
export function shoppingText(items: readonly ShoppingItem[], stores: readonly string[]): string {
  return byStore(items, stores).map(g => [...(g.store ? [g.store + ":"] : []), ...combine(g.items).map(i => "• " + i.text)].join("\n")).join("\n\n");
}
/** Ticked things leave the list and are remembered, so they can be added again. */
export function clearCart(plan: ShabbosPlan, done: readonly ShoppingItem[]): ShabbosPlan {
  const bought = [...combine(done).map(({ text, store }) => ({ text, ...(store ? { store } : {}) })), ...(plan.bought ?? []).filter(b => !done.some(d => isSameItem(d.text, b.text)))];
  return { ...plan, shopping: plan.shopping.filter(i => !done.some(d => d.id === i.id)), bought: bought.filter((b, i) => bought.findIndex(x => x.text.toLowerCase() === b.text.toLowerCase()) === i).slice(0, 60) };
}
/** Bought before and not on the list now. */
export const buyAgain = (plan: ShabbosPlan, store?: string | null) => (plan.bought ?? [])
  .filter(b => (!store || b.store === store) && !plan.shopping.some(i => isSameItem(i.text, b.text))).slice(0, 12);
/** The first running list: what was still to buy when shopping was part of each Shabbos plan. Newest plan first. */
export function firstList(plans: readonly ShabbosPlan[]): ShabbosPlan {
  const shopping: ShoppingItem[] = [];
  for (const item of plans.flatMap(p => p.shopping)) if (!item.done && !shopping.some(i => i.text.toLowerCase() === item.text.toLowerCase())) shopping.push(item);
  const stores = plans.find(p => p.stores)?.stores;
  return { meals: [], shopping: shopping.slice(0, 150), ...(stores ? { stores } : {}) };
}
/** Last time's list with the ticks cleared. */
export const nextTodo = (todo: readonly PlanItem[] | undefined) => todo?.map(i => ({ ...i, done: false }));
