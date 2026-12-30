import { z } from "zod";
import { COVER_IDS, LETTERING_IDS, MAX_NAME, type Cover, type Lettering } from "../content/covers";

/** "me": only its owner. "shared": the people they share their Shabbos plan with too. */
export const seenBySchema = z.enum(["me", "shared"]);
export type SeenBy = z.infer<typeof seenBySchema>;
/** `from`: "you", "sample" for one of Beseder's, or the name of the person whose it is. Only they can change it. `kept`: it is by someone else, and they put it in their kitchen. */
export interface Cookbook { id: string; name: string; cover: Cover; lettering: Lettering; seenBy: SeenBy; recipeIds: string[]; from: string; about: string; kept: boolean; /** How many people did. */ adds: number; /** From Browse: by Beseder, or by someone they don't share a plan with. */ far?: boolean; /** Anyone can find it in Browse. */ isPublished?: boolean; /** An admin took it down. */ isHidden?: boolean }

export const MAX_BOOKS = 40;
export const MAX_DISHES = 500;
const dishes = z.array(z.string().min(1).max(64)).max(MAX_DISHES);
const id = z.string().uuid(), name = z.string().trim().min(1).max(MAX_NAME), cover = z.enum(COVER_IDS), lettering = z.enum(LETTERING_IDS);
/** `share`: they were asked, and the private dishes in it are to be shared too. */
const share = z.boolean().optional();
/** The name on a published cookbook. Nobody can pass for Beseder, or for the words the app itself uses. */
export const bylineSchema = z.string().trim().min(1).max(40).refine(name => !/beseder|^(you|sample)$/i.test(name.replace(/[^\p{L}]/gu, "")), "Taken");
export const bookAction = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), name, cover, lettering, seenBy: seenBySchema, recipeIds: dishes, share }),
  z.object({ action: z.literal("change"), id, name, cover, lettering, seenBy: seenBySchema, share }),
  z.object({ action: z.literal("dishes"), id, add: dishes, remove: dishes, share }),
  z.object({ action: z.literal("remove"), id }),
  // Beseder's ids aren't uuids.
  z.object({ action: z.literal("keep"), id: z.string().min(1).max(64), on: z.boolean() }),
  z.object({ action: z.literal("publish"), id, byline: bylineSchema, about: z.string().trim().max(200), credits: z.array(z.object({ id: z.string().uuid(), credit: z.string().trim().max(60) })).max(MAX_DISHES), share }),
  z.object({ action: z.literal("unpublish"), id }),
  z.object({ action: z.literal("report"), id, why: z.string().trim().min(1).max(500) }),
  // Only for admins.
  z.object({ action: z.literal("hide"), id, on: z.boolean() }),
]);
export type BookAction = z.infer<typeof bookAction>;

interface Dish { id: string; seenBy: SeenBy }
/** The rule: a private dish is never in a cookbook other people can see. */
export const fits = (dish: Pick<Dish, "seenBy">, book: Pick<Cookbook, "seenBy">) => book.seenBy === "me" || dish.seenBy === "shared";
export const privateIn = <T extends Dish>(dishes: readonly T[], recipeIds: readonly string[]): T[] => dishes.filter(d => d.seenBy === "me" && recipeIds.includes(d.id));
export function withDishes(now: readonly string[], add: readonly string[], remove: readonly string[]): string[] {
  return [...new Set([...now, ...add])].filter(i => !remove.includes(i)).slice(0, MAX_DISHES);
}
/** On their shelf: their own, their family's, and the ones they added. The rest are in Browse. */
export const onShelf = (book: Pick<Cookbook, "far" | "kept">) => !book.far || book.kept;
/** Which cookbook each dish comes from: the first one by whoever wrote it. */
export function homesOf(books: readonly Cookbook[], recipes: readonly { id: string; from: string }[]): Map<string, Cookbook> {
  const makers = new Map(recipes.map(r => [r.id, r.from])), homes = new Map<string, Cookbook>();
  for (const b of books) for (const id of b.recipeIds) if (makers.get(id) === b.from && !homes.has(id)) homes.set(id, b);
  return homes;
}
/** Their own kitchen: what they or their family wrote, what they starred, and what is in a cookbook of theirs or one they added. Everything else is in Browse. */
export function inKitchen<T extends { id: string; far?: boolean; starred: boolean }>(recipes: readonly T[], books: readonly Pick<Cookbook, "from" | "recipeIds" | "kept">[]): T[] {
  const kept = new Set(books.filter(b => b.from === "you" || b.kept).flatMap(b => b.recipeIds));
  return recipes.filter(r => !r.far || r.starred || kept.has(r.id));
}
export const countText = (n: number) => `${n} ${n === 1 ? "dish" : "dishes"}`;
