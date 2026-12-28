"use client";

import { useState, type ReactNode } from "react";
import { CopyPlus, Plus, ShoppingBasket, UserPlus, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AddBox, RemoveButton, TickList } from "@/components/ui/tick-list";
import { cn } from "@/lib/cn";
import { copyFrom, hasFood, mealIn, withMeal, type Meal, type PlanItem, type ShabbosPlan } from "../lib/plan";
import { useShabbosPlan } from "../lib/use-shabbos-plan";

const newItem = (text: string): PlanItem => ({ id: crypto.randomUUID(), text, done: false });
const flip = (items: PlanItem[], id: string) => items.map(i => i.id === id ? { ...i, done: !i.done } : i);
const count = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

export function ShabbosPlanner({ date, title, meals }: { date: string; title: string; meals: Meal[] }) {
  const { plan, previous, loadFailed, retryLoad, state, update, retrySave } = useShabbosPlan(date);
  return (
    <section aria-labelledby="planner-heading" className="space-y-2 py-2">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 id="planner-heading" className="text-lg font-bold text-text">{title}</h2>
        {plan && <p role="status" className="text-sm text-text-muted">{state === "saving" ? "Saving…" : ""}</p>}
      </div>
      {loadFailed ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text">
          <p>Your plan didn’t load.</p><Button size="sm" variant="secondary" onClick={retryLoad}>Try again</Button>
        </Card>
      ) : !plan ? <p role="status" className="py-6 text-sm text-text-muted">Loading your plan…</p>
        : <Plan plan={plan} previous={previous} meals={meals} update={update} />}
      {state === "failed" && (
        <Card role="alert" className="flex items-center justify-between gap-3 p-4 text-sm text-text">
          <p>Your last change isn’t saved yet.</p><Button size="sm" variant="secondary" onClick={retrySave}>Try again</Button>
        </Card>
      )}
      {state === "replaced" && <p role="alert" className="text-sm text-text">This plan was changed on another device, so we’re showing that version. Your last change here wasn’t saved.</p>}
    </section>
  );
}

function Plan({ plan, previous, meals, update }: { plan: ShabbosPlan; previous: ShabbosPlan | null; meals: Meal[]; update: (next: ShabbosPlan) => void }) {
  const [chosen, setChosen] = useState(meals[0]?.id);
  const meal = meals.find(m => m.id === chosen) ?? meals[0];
  if (!meal) return null;
  const now = mealIn(plan, meal.id);
  const setDishes = (dishes: PlanItem[]) => update(withMeal(plan, { ...now, dishes }));
  const ideas = meal.ideas.filter(idea => !now.dishes.some(d => d.text.toLowerCase().includes(idea.toLowerCase())));

  return (
    <div className="space-y-3">
      {!hasFood(plan) && previous && (
        <button type="button" onClick={() => update(copyFrom(previous, plan, meals, () => crypto.randomUUID()))}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-left text-brand">
          <CopyPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0"><span className="block text-base font-bold text-text">Copy last time</span><span className="block text-sm text-text">Same menu and shopping list, ready to change</span></span>
        </button>
      )}
      <Card className="overflow-hidden">
        <div role="group" aria-label="Meal" className="no-scrollbar flex gap-2 overflow-x-auto bg-accent-soft p-3">
          {meals.map(m => {
            const { guests, dishes } = mealIn(plan, m.id);
            return (
              <button key={m.id} type="button" aria-pressed={m.id === meal.id} onClick={() => setChosen(m.id)}
                className={cn("min-h-14 shrink-0 rounded-lg px-4 py-2 text-left", m.id === meal.id ? "bg-surface shadow-soft" : "")}>
                <span className="block whitespace-nowrap text-base font-bold text-text">{m.label}</span>
                <span className="block whitespace-nowrap text-sm text-accent">{guests.length || dishes.length
                  ? [guests.length && count(guests.length, "guest"), dishes.length && count(dishes.length, "dish", "dishes")].filter(Boolean).join(" · ") : "Nothing yet"}</span>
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
      <Card className="p-4">
        <Heading icon={<ShoppingBasket className="h-5 w-5" />}>Shopping list</Heading>
        <TickList items={plan.shopping} onToggle={id => update({ ...plan, shopping: flip(plan.shopping, id) })} onRemove={id => update({ ...plan, shopping: plan.shopping.filter(i => i.id !== id) })} />
        <AddBox label="Add to the shopping list" placeholder="Add an item" full={plan.shopping.length >= 150} onAdd={t => update({ ...plan, shopping: [...plan.shopping, newItem(t)] })} />
      </Card>
    </div>
  );
}

function Heading({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h3 className="flex items-center gap-2 text-base font-bold text-text"><span aria-hidden="true" className="text-info">{icon}</span>{children}</h3>;
}
