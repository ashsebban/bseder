"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, CopyPlus, Plus, ShoppingBasket, UserPlus, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AddBox, RemoveButton, TickList } from "@/components/ui/tick-list";
import { cn } from "@/lib/cn";
import { copyFrom, hasFood, mealIn, withMeal, type Meal, type PlanItem, type ShabbosPlan } from "../lib/plan";
import type { useShabbosPlan } from "../lib/use-shabbos-plan";
import { SharePlan } from "./share-plan";

const newItem = (text: string): PlanItem => ({ id: crypto.randomUUID(), text, done: false });
const flip = (items: PlanItem[], id: string) => items.map(i => i.id === id ? { ...i, done: !i.done } : i);
const count = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

type Saved = ReturnType<typeof useShabbosPlan>;
interface PartProps { plan: ShabbosPlan; meals: Meal[]; update: (next: ShabbosPlan) => void }

/** Meals or getting ready for one Shabbos. The plan is loaded once, above, so changing parts never loses a change. */
export function ShabbosPlanner({ saved, part, meals }: { saved: Saved; part: "meals" | "todo"; meals: Meal[] }) {
  const { plan, previous, loadFailed, retryLoad, state, update, retrySave } = saved;
  return (
    <div className="space-y-3">
      {loadFailed ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text">
          <p>Your plan didn’t load.</p><Button size="sm" variant="secondary" onClick={retryLoad}>Try again</Button>
        </Card>
      ) : !plan ? <p role="status" className="py-6 text-sm text-text-muted">Loading your plan…</p> : <>
        <SharePlan sharedWith={saved.sharedWith} onChange={saved.reload} />
        {part === "todo" ? <PrepList plan={plan} update={update} /> : <>
          {!hasFood(plan) && previous && (
            <button type="button" onClick={() => update(copyFrom(previous, plan, meals, () => crypto.randomUUID()))}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-left text-brand">
              <CopyPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0"><span className="block text-base font-bold text-text">Copy last time</span><span className="block text-sm text-text">Same menu, ready to change</span></span>
            </button>
          )}
          <Meals plan={plan} meals={meals} update={update} />
          <Link href="/shopping" className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-base font-semibold text-text">
            <ShoppingBasket className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" /><span className="flex-1">Shopping list</span><ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          </Link>
        </>}
      </>}
      {state === "failed" && (
        <Card role="alert" className="flex items-center justify-between gap-3 p-4 text-sm text-text">
          <p>Your last change isn’t saved yet.</p><Button size="sm" variant="secondary" onClick={retrySave}>Try again</Button>
        </Card>
      )}
    </div>
  );
}

function Meals({ plan, meals, update }: PartProps) {
  const [chosen, setChosen] = useState(meals[0]?.id);
  const meal = meals.find(m => m.id === chosen) ?? meals[0];
  if (!meal) return null;
  const now = mealIn(plan, meal.id);
  const setDishes = (dishes: PlanItem[]) => update(withMeal(plan, { ...now, dishes }));
  const ideas = meal.ideas.filter(idea => !now.dishes.some(d => d.text.toLowerCase().includes(idea.toLowerCase())));

  return (
    <Card className="overflow-hidden">
      {/* All of them in view: three in a row, and a second row when Yom Tov makes more. */}
      <div role="group" aria-label="Meal" className={cn("grid gap-1 bg-accent-soft p-2", meals.length === 2 || meals.length === 4 ? "grid-cols-2" : "grid-cols-3")}>
        {meals.map(m => {
          const { guests, dishes } = mealIn(plan, m.id);
          return (
            <button key={m.id} type="button" aria-pressed={m.id === meal.id} onClick={() => setChosen(m.id)}
              className={cn("flex min-h-16 min-w-0 flex-col items-center justify-center rounded-lg px-1 py-2 text-center", m.id === meal.id ? "bg-surface shadow-soft" : "")}>
              <span className="max-w-full text-sm font-bold leading-tight text-text sm:text-base">{m.label}</span>
              <span className="mt-0.5 max-w-full text-xs leading-snug text-accent">{guests.length || dishes.length
                ? [guests.length && count(guests.length, "guest"), dishes.length && count(dishes.length, "dish", "dishes")].filter(Boolean).map(words => <span key={String(words)} className="block sm:inline sm:[&:not(:first-child)]:before:content-['_·_']">{words}</span>) : "Nothing yet"}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-6 p-4">
        <div>
          <Heading icon={<UserPlus className="h-5 w-5" />}>Who’s coming</Heading>
          {now.guests.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {now.guests.map(g => (
                <li key={g.id} className="flex max-w-full items-center rounded-full bg-brand-soft ps-4 text-base text-text">
                  <span className="min-w-0 break-words py-1.5">{g.name}</span>
                  <RemoveButton what={g.name} onClick={() => update(withMeal(plan, { ...now, guests: now.guests.filter(x => x.id !== g.id) }))} />
                </li>
              ))}
            </ul>
          )}
          <AddBox key={"guest" + meal.id} label="Add a guest" placeholder="Name, and any allergies" full={now.guests.length >= 60}
            onAdd={name => update(withMeal(plan, { ...now, guests: [...now.guests, { id: crypto.randomUUID(), name }] }))} />
        </div>
        <div>
          <Heading icon={<Utensils className="h-5 w-5" />}>Menu</Heading>
          <TickList items={now.dishes} onToggle={id => setDishes(flip(now.dishes, id))} onRemove={id => setDishes(now.dishes.filter(d => d.id !== id))} />
          {ideas.length > 0 && now.dishes.length < 34 && (
            <ul aria-label="Quick add" className="mt-2 flex flex-wrap gap-2">
              {ideas.map(idea => (
                <li key={idea}><button type="button" aria-label={`Add ${idea}`} onClick={() => setDishes([...now.dishes, newItem(idea)])}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed border-line px-3 text-sm font-semibold text-text-muted hover:border-brand/40 hover:text-brand">
                  <Plus className="h-4 w-4" aria-hidden="true" />{idea}</button></li>
              ))}
            </ul>
          )}
          <AddBox key={"dish" + meal.id} label="Add a dish" placeholder="Add a dish" full={now.dishes.length >= 40} onAdd={t => setDishes([...now.dishes, newItem(t)])} />
        </div>
      </div>
    </Card>
  );
}

function PrepList({ plan, update }: Omit<PartProps, "meals">) {
  const items = plan.todo ?? [];
  const set = (todo: PlanItem[]) => update({ ...plan, todo });
  return (
    <Card aria-label="Getting ready" className="p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-text">Getting ready</h2>
        {items.length > 0 && <p className="text-sm tabular-nums text-text-muted">{items.filter(i => i.done).length} of {items.length}</p>}
      </div>
      <TickList items={items} onToggle={id => set(flip(items, id))} onRemove={id => set(items.filter(i => i.id !== id))} />
      <AddBox label="Add something to do" placeholder="Add something" full={items.length >= 60} onAdd={text => set([...items, newItem(text)])} />
      <p className="mt-3 text-xs leading-relaxed text-text-muted">The list stays from week to week. The ticks clear after each Shabbos or Yom Tov.</p>
    </Card>
  );
}

function Heading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h3 className="flex items-center gap-2 text-base font-bold text-text"><span aria-hidden="true" className="text-info">{icon}</span>{children}</h3>;
}
