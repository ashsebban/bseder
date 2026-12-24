import { z } from "zod";

const id = z.string().min(1).max(64);
const text = z.string().trim().min(1).max(120);
const item = z.object({ id, text, done: z.boolean() });
export const planSchema = z.object({
  meals: z.array(z.object({
    /** From mealsFor below, e.g. "night-0". */
    id: z.string().regex(/^[a-z]+-\d{1,2}$/),
    guests: z.array(z.object({ id, name: text })).max(60),
    dishes: z.array(item).max(40),
  })).max(20),
  shopping: z.array(item).max(150),
});
export type ShabbosPlan = z.infer<typeof planSchema>;
export type PlanItem = z.infer<typeof item>;
export type PlanMeal = ShabbosPlan["meals"][number];

export const EMPTY_PLAN: ShabbosPlan = { meals: [], shopping: [] };
export const isPlanDate = (value: unknown): value is string => typeof value === "string" && /^20\d\d-[01]\d-[0-3]\d$/.test(value);

export interface Meal { id: string; label: string; ideas: string[] }
const NIGHT = ["Challah", "Fish", "Soup", "Main", "Sides", "Dessert"];
const DAY = ["Challah", "Salads", "Cholent", "Main", "Sides", "Dessert"];

/** The meals from the first day to the last, by day of the week. Yom Kippur has one before and one after. */
export function mealsFor(firstDay: Date, lastDay: Date, isYomKippur: boolean): Meal[] {
  if (isYomKippur) return [
    { id: "before-0", label: "Before the fast", ideas: ["Challah", "Soup", "Main", "Sides"] },
    { id: "after-0", label: "Break fast", ideas: ["Juice", "Bagels", "Eggs", "Salads", "Cake"] },
  ];
  const meals: Meal[] = [];
  const name = (day: Date) => day.getDay() === 6 ? "Shabbos" : day.toLocaleDateString("en-US", { weekday: "long" });
  const day = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate(), 12);
  const last = new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate(), 12);
  for (let i = 0; day <= last && i < 5; i += 1, day.setDate(day.getDate() + 1)) {
    const eve = new Date(day);
    eve.setDate(eve.getDate() - 1);
    meals.push({ id: `night-${i}`, label: `${name(eve)} night`, ideas: NIGHT }, { id: `day-${i}`, label: `${name(day)} lunch`, ideas: DAY });
    if (day.getDay() === 6) meals.push({ id: `third-${i}`, label: "Seudah shlishis", ideas: ["Challah", "Fish", "Salads", "Cake"] });
  }
  return meals;
}

export function mealIn(plan: ShabbosPlan, id: string): PlanMeal {
  return plan.meals.find(m => m.id === id) ?? { id, guests: [], dishes: [] };
}
export function withMeal(plan: ShabbosPlan, meal: PlanMeal): ShabbosPlan {
  return { ...plan, meals: plan.meals.some(m => m.id === meal.id) ? plan.meals.map(m => m.id === meal.id ? meal : m) : [...plan.meals, meal] };
}
/** Last time's dishes and shopping, unticked, added to what is there. Guests change, so they aren't copied. */
export function copyFrom(previous: ShabbosPlan, current: ShabbosPlan, meals: readonly Meal[], newId: () => string): ShabbosPlan {
  const fresh = (from: PlanItem[], to: PlanItem[]) => {
    const have = new Set(to.map(i => i.text.toLowerCase()));
    return [...to, ...from.filter(i => !have.has(i.text.toLowerCase())).map(i => ({ id: newId(), text: i.text, done: false }))];
  };
  let next: ShabbosPlan = { ...current, shopping: fresh(previous.shopping, current.shopping).slice(0, 150) };
  for (const { id } of meals) {
    const now = mealIn(current, id);
    const dishes = fresh(mealIn(previous, id).dishes, now.dishes).slice(0, 40);
    if (dishes.length) next = withMeal(next, { ...now, dishes });
  }
  return next;
}
export const hasFood = (plan: ShabbosPlan) => plan.shopping.length > 0 || plan.meals.some(m => m.dishes.length > 0);
