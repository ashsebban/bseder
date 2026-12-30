import { fetchApi } from "@/lib/api-client";
import type { ShabbosPlan } from "@/features/shabbos/lib/plan";
import type { BookAction, Cookbook, SeenBy } from "./books";
import type { Recipe, RecipeData } from "./recipe";

/** Everything on the cookbook page. Every change but a star answers with all of it. */
export interface Kitchen { recipes: Recipe[]; cookbooks: Cookbook[]; isSharing: boolean; name: string; isAdmin: boolean }
export type Changed = Kitchen & { id: string };
export const loadKitchen = (book: string | null) => fetchApi<Kitchen>("/api/recipes" + (book ? `?book=${encodeURIComponent(book)}` : ""));
export type RecipeAction = { action: "add"; recipe: RecipeData; seenBy: SeenBy; basedOn?: string } | { action: "change"; id: string; recipe: RecipeData; seenBy: SeenBy } | { action: "remove"; id: string };
export const saveRecipe = (body: RecipeAction) => fetchApi<Changed>("/api/recipes", { method: "POST", body: JSON.stringify(body) });
export const saveStar = (id: string, on: boolean) => fetchApi<{ id: string }>("/api/recipes", { method: "POST", body: JSON.stringify({ action: "star", id, on }) });
export const reportBook = (id: string, why: string) => fetchApi<{ id: string }>("/api/cookbooks", { method: "POST", body: JSON.stringify({ action: "report", id, why }) });
export const saveBook = (body: BookAction) => fetchApi<Changed>("/api/cookbooks", { method: "POST", body: JSON.stringify(body) });

interface Loaded { plan: ShabbosPlan; revision: number; list: string }
export const loadPlan = (date: string) => fetchApi<Loaded>(`/api/shabbos-plan?date=${date}`);
/** Changes a plan from outside its own page. Whatever someone else changed meanwhile is kept. */
export async function changePlan(date: string, change: (plan: ShabbosPlan) => ShabbosPlan): Promise<void> {
  const { plan: base, revision, list } = await loadPlan(date), plan = change(base);
  if (plan !== base) await fetchApi("/api/shabbos-plan", { method: "PUT", body: JSON.stringify({ date, plan, base, revision, list }) });
}
