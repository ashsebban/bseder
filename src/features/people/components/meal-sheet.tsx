"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { changePlan } from "@/features/cookbook/lib/api";
import { headcount, mealIn, withMeal, type Meal } from "@/features/shabbos/lib/plan";
import { cn } from "@/lib/cn";
import { invite, type Person } from "../lib/person";
import { Face } from "./face";
import { Stepper } from "./stepper";

interface Props { person: Person; /** The rest of the family who have a card. */ family: Person[]; /** And how many don't. */ more: number; date: string; meals: Meal[]; onClose: () => void; onDone: () => void }

/** Puts someone on one of this week's meals, with whoever comes along. */
export function MealSheet({ person, family, more, date, meals, onClose, onDone }: Props) {
  const everyone = [person, ...family.filter(p => p.id !== person.id)];
  const [mealId, setMealId] = useState(meals[0]?.id ?? "");
  const [coming, setComing] = useState<ReadonlySet<string>>(() => new Set(everyone.map(p => p.id)));
  const [others, setOthers] = useState(more);
  const [state, setState] = useState<"" | "saving" | "failed" | "full">("");
  const [added, setAdded] = useState<{ total: number } | null>(null);
  const meal = meals.find(m => m.id === mealId), picked = everyone.filter(p => coming.has(p.id)), count = picked.length + others;
  async function add() {
    setState("saving");
    try {
      let total = 0;
      await changePlan(date, plan => {
        const now = mealIn(plan, mealId), guests = invite(now.guests, picked, others);
        total = guests.length > 60 ? 0 : headcount(guests);
        return total ? withMeal(plan, { ...now, guests }) : plan;
      });
      if (!total) return setState("full");
      setAdded({ total });
      onDone();
    } catch { setState("failed"); }
  }
  if (added) return (
    <ResponsiveDialog open onClose={onClose} title="Added">
      <div className="space-y-4 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success text-onSuccess"><Check className="h-7 w-7" aria-hidden="true" /></span>
        <p role="status" className="text-base text-text">{picked.map(p => p.name).join(", ")} {count === 1 ? "is" : "are"} on {meal?.label}. That makes {added.total} {added.total === 1 ? "guest" : "guests"}. Beseder doesn’t tell them, so let them know.</p>
        <Link href={`/shabbos?show=meals&meal=${mealId}`} className="flex min-h-12 items-center justify-center rounded-lg bg-brand px-3 text-base font-semibold text-onBrand">See the meal</Link>
      </div>
    </ResponsiveDialog>
  );
  return (
    <ResponsiveDialog open onClose={onClose} title="Add to a meal" footer={<>
      {(state === "failed" || state === "full") && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{state === "full" ? "That meal’s list is full." : "That didn’t save. Try again."}</p>}
      <Button className="w-full" disabled={!meal || !picked.length || state === "saving"} onClick={add}>{state === "saving" ? "Adding…" : count > 1 ? `Add ${count} people` : "Add"}</Button>
    </>}>
      <fieldset>
        <legend className="text-sm font-semibold text-text">Which meal?</legend>
        <div className="mt-1 grid gap-2">
          {meals.map(m => <button key={m.id} type="button" aria-pressed={m.id === mealId} onClick={() => setMealId(m.id)} className={cn("flex min-h-12 items-center justify-between rounded-lg border px-3 text-left text-base font-semibold", m.id === mealId ? "border-brand bg-brand-soft text-text" : "border-line text-text-muted")}>{m.label}{m.id === mealId && <Check className="h-5 w-5 text-brand" aria-hidden="true" />}</button>)}
        </div>
      </fieldset>
      <fieldset className="mt-5 space-y-3">
        <legend className="text-sm font-semibold text-text">Who’s coming?</legend>
        {everyone.length > 1 && <ul>{everyone.map(p => {
          const on = coming.has(p.id);
          return <li key={p.id}><label className="flex min-h-12 cursor-pointer items-center gap-3 text-base text-text">
            <input type="checkbox" className="peer sr-only" checked={on} onChange={() => { const next = new Set(coming); if (on) next.delete(p.id); else next.add(p.id); setComing(next); }} />
            <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", on ? "border-brand bg-brand text-onBrand" : "border-line-strong")}>{on && <Check className="h-4 w-4" />}</span>
            <Face person={p} size="sm" /><span className="min-w-0 break-words">{p.name}</span>
          </label></li>;
        })}</ul>}
        <Stepper label="More with them" hint="Such as children" value={others} min={0} max={30} onChange={setOthers} />
      </fieldset>
    </ResponsiveDialog>
  );
}
