import { z } from "zod";
import { COVER_IDS, LETTERING_IDS, MAX_NAME, type Cover, type Lettering } from "../content/covers";

/** "me": only its owner. "shared": the people they share their Shabbos plan with too. */
export const seenBySchema = z.enum(["me", "shared"]);
export type SeenBy = z.infer<typeof seenBySchema>;
/** `from`: "you", or the name of the person whose it is. Only they can change it. */
export interface Cookbook { id: string; name: string; cover: Cover; lettering: Lettering; seenBy: SeenBy; recipeIds: string[]; from: string }

export const MAX_BOOKS = 40;
export const MAX_DISHES = 500;
const dishes = z.array(z.string().min(1).max(64)).max(MAX_DISHES);
const id = z.string().uuid(), name = z.string().trim().min(1).max(MAX_NAME), cover = z.enum(COVER_IDS), lettering = z.enum(LETTERING_IDS);
/** `share`: they were asked, and the private dishes in it are to be shared too. */
const share = z.boolean().optional();
export const bookAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), name, cover, lettering, seenBy: seenBySchema, recipeIds: dishes, share }),
  z.object({ action: z.literal("change"), id, name, cover, lettering, seenBy: seenBySchema, share }),
  z.object({ action: z.literal("dishes"), id, add: dishes, remove: dishes, share }),
  z.object({ action: z.literal("remove"), id }),
]);
export type BookAction = z.infer<typeof bookAction>;

interface Dish { id: string; seenBy: SeenBy }
/** The rule: a private dish is never in a cookbook other people can see. */
export const fits = (dish: Pick<Dish, "seenBy">, book: Pick<Cookbook, "seenBy">) => book.seenBy === "me" || dish.seenBy === "shared";
export const privateIn = <T extends Dish>(dishes: readonly T[], recipeIds: readonly string[]): T[] => dishes.filter(d => d.seenBy === "me" && recipeIds.includes(d.id));
export function withDishes(now: readonly string[], add: readonly string[], remove: readonly string[]): string[] {
  return [...new Set([...now, ...add])].filter(i => !remove.includes(i)).slice(0, MAX_DISHES);
}
/** Their own kitchen: what they or their family wrote, what they starred, and what is in one of their cookbooks. Everything else is in Browse. */
export function inKitchen<T extends { id: string; from: string; starred: boolean }>(recipes: readonly T[], books: readonly Pick<Cookbook, "from" | "recipeIds">[]): T[] {
  const kept = new Set(books.filter(b => b.from === "you").flatMap(b => b.recipeIds));
  return recipes.filter(r => r.from !== "sample" || r.starred || kept.has(r.id));
}
export const countText = (n: number) => `${n} ${n === 1 ? "dish" : "dishes"}`;
