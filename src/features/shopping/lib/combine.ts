import type { ShoppingItem } from "../../shabbos/lib/plan";
import { addUp, sameKey } from "../../cookbook/lib/ingredient";

export interface ShoppingLine { /** Its first item's, so it stays put when more is added. */ id: string; text: string; done: boolean; store?: string; items: ShoppingItem[]; dishes: Dish[] }
export interface Dish { id: string; title: string }

export const dishesOf = (item: ShoppingItem): Dish[] => [...(item.recipe ? [item.recipe] : []), ...(item.also ?? [])];
/**
 * The same thing for two dishes is one line. Only what is shown is added up: each dish's own amount stays saved, so two
 * people can add to the list at once and the total is still right.
 */
export function combine(items: readonly ShoppingItem[]): ShoppingLine[] {
  const lines = new Map<string, ShoppingItem[]>();
  for (const item of items) {
    const key = [item.done, item.store ?? "", sameKey(item.text)].join("\n");
    lines.set(key, [...lines.get(key) ?? [], item]);
  }
  return [...lines.values()].map(same => {
    const { id, done, store } = same[0]!, dishes = same.flatMap(dishesOf);
    return { id, done, store, items: same, text: addUp(same.map(i => i.text)), dishes: dishes.filter((d, i) => dishes.findIndex(x => x.id === d.id) === i) };
  });
}
/** Someone wrote a line their own way. It becomes one item, still for the same dishes. */
export function rewrite(shopping: readonly ShoppingItem[], line: ShoppingLine, text: string): ShoppingItem[] {
  const [recipe, ...also] = line.dishes, gone = new Set(line.items.slice(1).map(i => i.id));
  return shopping.filter(i => !gone.has(i.id)).map(i => i.id === line.id ? { ...i, text, ...(recipe ? { recipe } : {}), ...(also.length ? { also: also.slice(0, 20) } : {}) } : i);
}
