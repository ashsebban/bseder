import { z } from "zod";

/** Where they are in a recipe, kept on this phone so closing the page while something is in the oven loses nothing. */
const cookingSchema = z.object({ times: z.number().positive().max(100), /** Ingredients that are out, by their place in the recipe. */ out: z.array(z.number().int()), /** The step they were on. */ step: z.number().int().min(0), /** Looking at a step, not at the ingredients. */ isStep: z.boolean(), /** Notices a recipe that was changed since. */ recipe: z.string(), at: z.number() });
export type Cooking = z.infer<typeof cookingSchema>;
const DAY = 86_400_000;
export const keyOf = (scope: string, id: string) => ["beseder.cooking.v1", scope, id].join(":");
/** Null when there is nothing to go back to: never started, over a day ago, or the recipe has changed. */
export function readCooking(saved: string | null, recipe: string, now: number): Cooking | null {
  try {
    const found = cookingSchema.parse(JSON.parse(saved ?? ""));
    return found.recipe === recipe && now - found.at < DAY ? found : null;
  } catch { return null; }
}
