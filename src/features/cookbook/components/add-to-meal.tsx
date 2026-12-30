"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { SHOPPING, type Meal, type ShabbosPlan } from "@/features/shabbos/lib/plan";
import { changePlan, loadPlan } from "../lib/api";
import { addToMeal, addToShopping, clash, isStaple, KINDS, onList, type Recipe } from "../lib/recipe";

interface Props { recipe: Recipe; all: readonly Recipe[]; date: string; meals: Meal[]; /** Chosen before coming to the cookbook. */ start: string | null; onClose: () => void }

/** Pick the meal, untick what's in the kitchen, and one button does both. */
export function AddToMeal({ recipe, all, date, meals, start, onClose }: Props) {
  const [mealId, setMealId] = useState(() => meals.find(m => m.id === start)?.id ?? meals.find(m => m.courses.includes(recipe.course))?.id ?? meals[0]?.id ?? "");
  const [plans, setPlans] = useState<{ plan: ShabbosPlan; list: ShabbosPlan } | null>(null);
  const [need, setNeed] = useState<ReadonlySet<string>>(new Set());
  const [state, setState] = useState<"" | "saving" | "failed" | "done">("");
  const [added, setAdded] = useState(0);
  const items = [...new Set(recipe.ingredients)];
  useEffect(() => {
    Promise.all([loadPlan(date), loadPlan(SHOPPING)]).then(([a, b]) => {
      setPlans({ plan: a.plan, list: b.plan });
      setNeed(new Set(recipe.ingredients.filter(i => !isStaple(i) && !onList(b.plan, recipe.id, i, recipe.ingredients))));
    }, () => setState("failed"));
  }, [date, recipe]);
  const meal = meals.find(m => m.id === mealId), other = plans && clash(plans.plan, mealId, recipe, all);
  const toBuy = items.filter(i => need.has(i));
  async function add() {
    setState("saving");
    const newId = () => crypto.randomUUID();
    try {
      await changePlan(date, plan => addToMeal(plan, mealId, recipe, newId));
      await changePlan(SHOPPING, list => addToShopping(list, recipe, toBuy, newId));
      setAdded(toBuy.length);
      setState("done");
    } catch { setState("failed"); }
  }
  if (state === "done") return (
    <ResponsiveDialog open onClose={onClose} title="Added">
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success text-onSuccess"><Check className="h-7 w-7" aria-hidden="true" /></span>
        <p role="status" className="text-base text-text">{recipe.title} is on {meal?.label}{added ? `, and ${added} ${added === 1 ? "ingredient is" : "ingredients are"} on your shopping list` : ""}.</p>
        <div className="flex gap-2">
          <Link href={`/shabbos?show=meals&meal=${mealId}`} className="flex min-h-12 flex-1 items-center justify-center rounded-lg bg-brand px-3 text-base font-semibold text-onBrand">See the menu</Link>
          {added > 0 && <Link href="/shopping" className="flex min-h-12 flex-1 items-center justify-center rounded-lg border border-line px-3 text-base font-semibold text-text">Shopping list</Link>}
        </div>
      </div>
    </ResponsiveDialog>
  );
  return (
    <ResponsiveDialog open onClose={onClose} title="Add to a meal" description={recipe.serves ? `${recipe.title}, for ${recipe.serves}` : recipe.title} footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{plans ? "That didn’t save. Try again." : "Your plan didn’t load. Close this and try again."}</p>}
      <Button className="w-full" disabled={!plans || !meal || state === "saving"} onClick={add}>{state === "saving" ? "Adding…" : toBuy.length ? `Add, with ${toBuy.length} to buy` : "Add"}</Button>
    </>}>
      <fieldset>
        <legend className="text-sm font-semibold text-text">Which meal?</legend>
        <div className="mt-1 grid gap-2">
          {meals.map(m => (
            <button key={m.id} type="button" aria-pressed={m.id === mealId} onClick={() => setMealId(m.id)} className={cn("flex min-h-12 items-center justify-between rounded-lg border px-3 text-left text-base font-semibold", m.id === mealId ? "border-brand bg-brand-soft text-text" : "border-line text-text-muted")}>{m.label}{m.id === mealId && <Check className="h-5 w-5 text-brand" aria-hidden="true" />}</button>
          ))}
        </div>
      </fieldset>
      {other && <p role="note" className="mt-3 rounded-lg border border-line-strong px-3 py-2 text-sm text-text">This is {KINDS[recipe.kind].toLowerCase()}, and {other.title} on this meal is {KINDS[other.kind].toLowerCase()}.</p>}
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-text">What do you need to buy?</legend>
        <ul className="mt-1 divide-y divide-line/60">
          {items.map(i => {
            const listed = plans && onList(plans.list, recipe.id, i, recipe.ingredients), already = !!listed, on = need.has(i);
            return (
              <li key={i}><label className={cn("flex min-h-12 items-start gap-3 py-3 text-base leading-6", !already && "cursor-pointer")}>
                <input type="checkbox" className="peer sr-only" disabled={!plans || already} checked={on || already} onChange={() => { const next = new Set(need); if (on) next.delete(i); else next.add(i); setNeed(next); }} />
                <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", on ? "border-brand bg-brand text-onBrand" : "border-line-strong text-text-muted")}>{(on || already) && <Check className="h-4 w-4" />}</span>
                <span className={cn("min-w-0 flex-1 break-words", on ? "text-text" : "text-text-muted")}>{i}</span>
                {listed && <span className="max-w-[45%] shrink-0 break-words text-right text-sm text-text-muted">{listed.text === i ? "On your list" : `List has ${listed.text}`}</span>}
              </label></li>
            );
          })}
        </ul>
      </fieldset>
    </ResponsiveDialog>
  );
}
