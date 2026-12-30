import { fetchApi } from "@/lib/api-client";
import type { ShabbosPlan } from "@/features/shabbos/lib/plan";
import type { Recipe, RecipeData } from "./recipe";

export const loadRecipes = () => fetchApi<{ recipes: Recipe[] }>("/api/recipes").then(r => r.recipes);
type Action = { action: "add"; recipe: RecipeData } | { action: "change"; id: string; recipe: RecipeData } | { action: "remove"; id: string };
export const saveRecipe = (body: Action) => fetchApi<{ recipes: Recipe[]; id: string }>("/api/recipes", { method: "POST", body: JSON.stringify(body) });

interface Loaded { plan: ShabbosPlan; revision: number; list: string }
export const loadPlan = (date: string) => fetchApi<Loaded>(`/api/shabbos-plan?date=${date}`);
/** Changes a plan from outside its own page. Whatever someone else changed meanwhile is kept. */
export async function changePlan(date: string, change: (plan: ShabbosPlan) => ShabbosPlan): Promise<void> {
  const { plan: base, revision, list } = await loadPlan(date), plan = change(base);
  if (plan !== base) await fetchApi("/api/shabbos-plan", { method: "PUT", body: JSON.stringify({ date, plan, base, revision, list }) });
}
