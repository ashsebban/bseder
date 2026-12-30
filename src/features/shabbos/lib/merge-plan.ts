import { mealIn, type PlanMeal, type ShabbosPlan } from "./plan";

/**
 * Two people changed the same list. Both sets of changes are kept, item by item: what either added stays, what
 * either removed goes, and if both changed the same item, the later save wins.
 */
function mergeItems<T extends { id: string }>(base: readonly T[], mine: readonly T[], theirs: readonly T[], max: number): T[] {
  const before = new Map(base.map(i => [i.id, i])), here = new Map(mine.map(i => [i.id, i])), there = new Set(theirs.map(i => i.id));
  const kept = theirs.flatMap(their => {
    const my = here.get(their.id), old = before.get(their.id);
    if (!my) return old ? [] : [their];
    const merged: T = { ...their };
    for (const key of Object.keys({ ...old, ...my }) as (keyof T)[]) if (my[key] !== old?.[key]) merged[key] = my[key];
    return [merged];
  });
  return [...kept, ...mine.filter(i => !there.has(i.id) && !before.has(i.id))].slice(0, max);
}

export function mergePlans(base: ShabbosPlan, mine: ShabbosPlan, theirs: ShabbosPlan): ShabbosPlan {
  const ids = [...new Set([...theirs.meals, ...mine.meals].map(m => m.id))].slice(0, 20);
  const meals: PlanMeal[] = ids.map(id => {
    const [b, m, t] = [base, mine, theirs].map(plan => mealIn(plan, id)) as [PlanMeal, PlanMeal, PlanMeal];
    const host = JSON.stringify(m.host) === JSON.stringify(b.host) ? t.host : m.host;
    return { id, ...(host ? { host } : {}), guests: mergeItems(b.guests, m.guests, t.guests, 60), dishes: mergeItems(b.dishes, m.dishes, t.dishes, 40) };
  });
  const named = (list?: string[]) => (list ?? []).map(id => ({ id }));
  const stores = mine.stores && theirs.stores ? mergeItems(named(base.stores), named(mine.stores), named(theirs.stores), 20).map(s => s.id) : mine.stores ?? theirs.stores;
  const byText = (b: { text: string }) => b.text.toLowerCase();
  const mineTexts = new Set(mine.bought?.map(byText));
  const bought = mine.bought && theirs.bought ? [...mine.bought, ...theirs.bought.filter(b => !mineTexts.has(byText(b)))].slice(0, 60) : mine.bought ?? theirs.bought;
  const todo = mine.todo && theirs.todo ? mergeItems(base.todo ?? [], mine.todo, theirs.todo, 60) : mine.todo ?? theirs.todo;
  return { meals, shopping: mergeItems(base.shopping, mine.shopping, theirs.shopping, 150), ...(todo ? { todo } : {}), ...(stores ? { stores } : {}), ...(bought ? { bought } : {}) };
}

/** Someone joins: what they had is added to the family's plan, without doubles. */
export function addPlan(family: ShabbosPlan, joining: ShabbosPlan): ShabbosPlan {
  const isNew = (text: string, list: readonly string[]) => !list.some(t => t.toLowerCase() === text.toLowerCase());
  return mergePlans({ meals: [], shopping: [] }, {
    ...joining,
    todo: family.todo ? undefined : joining.todo, // their way of getting ready stays as it is
    meals: joining.meals.map(m => {
      const now = mealIn(family, m.id);
      return { ...m, host: now.host || now.guests.length ? undefined : m.host, guests: m.guests.filter(g => isNew(g.name, now.guests.map(x => x.name))), dishes: m.dishes.filter(d => isNew(d.text, now.dishes.map(x => x.text))) };
    }),
    shopping: joining.shopping.filter(i => isNew(i.text, family.shopping.map(x => x.text))),
  }, family);
}

/** What someone else added or changed between two copies, so it can be pointed out. */
export function changedIds(before: ShabbosPlan, after: ShabbosPlan): string[] {
  const all = (plan: ShabbosPlan) => new Map([...plan.meals.flatMap(m => [...m.guests, ...m.dishes, ...(m.host ? [m.host] : [])]), ...plan.shopping, ...(plan.todo ?? [])].map(i => [i.id, JSON.stringify(Object.entries(i).filter(([, v]) => v !== undefined).sort())]));
  const old = all(before);
  return [...all(after)].filter(([id, was]) => old.get(id) !== was).map(([id]) => id);
}
