"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChefHat, ChevronDown, ChevronRight, CopyPlus, Moon, Plus, ShoppingBasket, Sun, Sunset, UserPlus, Utensils, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AddBox, AddLine, RemoveButton, TickList } from "@/components/ui/tick-list";
import { useUndo } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { editingProps } from "../lib/people";
import { byCourse, copyFrom, hasFood, mealIn, putBack, withMeal, type Dish, type Meal, type PlanItem, type PlanMeal, type ShabbosPlan } from "../lib/plan";
import type { useShabbosPlan } from "../lib/use-shabbos-plan";
import { PersonDot } from "./share-plan";

const newItem = (text: string): PlanItem => ({ id: crypto.randomUUID(), text, done: false });
const flip = <T extends PlanItem>(items: T[], id: string) => items.map(i => i.id === id ? { ...i, done: !i.done } : i);
const count = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

type Saved = ReturnType<typeof useShabbosPlan>;
interface PartProps { plan: ShabbosPlan; meals: Meal[]; update: (next: ShabbosPlan) => void }

/** Meals or getting ready for one Shabbos. The plan is loaded once, above, so changing parts never loses a change. */
export function ShabbosPlanner({ saved, part, meals }: { saved: Saved; part: "meals" | "todo"; meals: Meal[] }) {
  const { plan, previous, loadFailed, retryLoad, state, update, retrySave } = saved;
  return (
    <div className="space-y-3" {...editingProps(part, saved.setHere)}>
      {loadFailed ? (
        <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text">
          <p>Your plan didn’t load.</p><Button size="sm" variant="secondary" onClick={retryLoad}>Try again</Button>
        </Card>
      ) : !plan ? <p role="status" className="py-6 text-sm text-text-muted">Loading your plan…</p> : <>
        {part === "todo" ? <PrepList plan={plan} update={update} fresh={saved.fresh} setHere={saved.setHere} /> : <>
          {!hasFood(plan) && previous && (
            <button type="button" onClick={() => update(copyFrom(previous, plan, meals, () => crypto.randomUUID()))}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-left text-brand">
              <CopyPlus className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0"><span className="block text-base font-bold text-text">Copy last time</span><span className="block text-sm text-text">Same menu, ready to change</span></span>
            </button>
          )}
          <Meals plan={plan} meals={meals} update={update} people={saved.people} fresh={saved.fresh} setHere={saved.setHere} />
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

const ICONS: Record<string, LucideIcon> = { night: Moon, day: Sun, third: Sunset };

/** Every meal in one list, so the whole Shabbos can be seen at once. One is open to change at a time. */
function Meals({ plan, meals, update, people, fresh, setHere }: PartProps & Pick<Saved, "people" | "fresh" | "setHere">) {
  const [open, setOpen] = useState<string | null>(() => { const asked = new URLSearchParams(window.location.search).get("meal"); return meals.find(m => m.id === asked)?.id ?? meals[0]?.id ?? null; });
  useEffect(() => setHere(open ?? "meals", false), [open, setHere]);
  const offerUndo = useUndo(), latest = useRef({ plan, update });
  latest.current = { plan, update };
  function remove(mealId: string, part: "guests" | "dishes", id: string) {
    const now = mealIn(plan, mealId), list: { id: string }[] = now[part], at = list.findIndex(i => i.id === id), item = now[part][at];
    if (!item) return;
    update(withMeal(plan, { ...now, [part]: list.filter(i => i.id !== id) }));
    offerUndo("name" in item ? item.name : item.text, () => {
      const { plan: then, update: save } = latest.current, meal = mealIn(then, mealId);
      save(withMeal(then, { ...meal, [part]: putBack(meal[part] as { id: string }[], item, at) }));
    });
  }
  return (
    <Card aria-label="Meals" className="divide-y divide-line/60">
      {meals.map(meal => {
        const now = mealIn(plan, meal.id), isOpen = open === meal.id, Icon = ICONS[meal.id.split("-")[0]!] ?? Utensils;
        const names = now.dishes.map(d => d.text).join(", ");
        const others = people.filter(p => p.here?.place === meal.id);
        const isFresh = !isOpen && [...now.guests, ...now.dishes].some(i => fresh.has(i.id));
        return (
          <section key={meal.id} aria-label={meal.label} data-place={meal.id}>
            <h2>
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : meal.id)} className={cn("flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition-colors duration-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none", isFresh && "bg-info/15")}>
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block text-base font-bold text-text">{meal.label}</span>
                  <span className="block truncate text-sm font-normal text-text-muted">{[now.guests.length > 0 && count(now.guests.length, "guest"), now.dishes.length > 0 && (isOpen ? count(now.dishes.length, "dish", "dishes") : names)].filter(Boolean).join(" · ") || "Nothing planned yet"}</span></span>
                {others.map(p => <PersonDot key={p.id} person={p} />)}
                <ChevronDown className={cn("h-5 w-5 shrink-0 text-text-muted transition-transform motion-reduce:transition-none", isOpen && "rotate-180")} aria-hidden="true" />
              </button>
            </h2>
            {isOpen && <OpenMeal meal={meal} now={now} fresh={fresh} onChange={next => update(withMeal(plan, next))} onRemove={(part, id) => remove(meal.id, part, id)} />}
          </section>
        );
      })}
    </Card>
  );
}

function OpenMeal({ meal, now, fresh, onChange, onRemove }: { onRemove: (part: "guests" | "dishes", id: string) => void; meal: Meal; now: PlanMeal; fresh: ReadonlySet<string>; onChange: (next: PlanMeal) => void }) {
  /** The course getting another dish. An empty one always has its line open. */
  const [adding, setAdding] = useState<string | null>(null);
  const setDishes = (dishes: Dish[]) => onChange({ ...now, dishes });
  const isFull = now.dishes.length >= 40;
  return (
    <div className="space-y-4 px-4 pb-4">
      <div>
        <h3 className="text-sm font-semibold text-text-muted">Who’s coming</h3>
        {now.guests.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {now.guests.map(g => (
              <li key={g.id} className={cn("flex max-w-full items-center rounded-full ps-4 text-base text-text", fresh.has(g.id) ? "bg-info/20" : "bg-brand-soft")}>
                <span className="min-w-0 break-words py-1.5">{g.name}</span>
                <RemoveButton what={g.name} onClick={() => onRemove("guests", g.id)} />
              </li>
            ))}
          </ul>
        )}
        {now.guests.length < 60 && <AddLine label="Add a guest" placeholder="Name, and any allergies" icon={<UserPlus className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />}
          onAdd={name => onChange({ ...now, guests: [...now.guests, { id: crypto.randomUUID(), name }] })} />}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-text-muted">Menu</h3>
        <ul className="divide-y divide-line/60">
          {byCourse(now.dishes, meal.courses).map(({ course, dishes }) => {
            const name = course ?? "Also", isAdding = !dishes.length || adding === name;
            return (
              <li key={name} aria-label={name} className="grid grid-cols-[92px_minmax(0,1fr)] gap-x-2">
                {dishes.length > 0 && !isFull && !isAdding
                  ? <button type="button" aria-label={`Another for ${name}`} onClick={() => setAdding(name)} className="flex min-h-12 items-center gap-1 self-start rounded-lg text-left text-base font-semibold leading-6 text-text">{name}<Plus className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" /></button>
                  : <div className="py-3 text-base font-semibold leading-6 text-text">{name}</div>}
                <div>
                  <TickList items={dishes.map(d => ({ ...d, fresh: fresh.has(d.id), action: d.recipe && (
                    <Link href={`/cookbook?recipe=${d.recipe}`} aria-label={`Recipe for ${d.text}`} className="flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><ChefHat className="h-5 w-5" aria-hidden="true" /></Link>
                  ) }))} onToggle={id => setDishes(flip(now.dishes, id))} onRename={(id, text) => setDishes(now.dishes.map(d => d.id === id ? { ...d, text, ...(course ? { course } : {}) } : d))} onRemove={id => onRemove("dishes", id)} />
                  {!isFull && isAdding && <AddLine key={name} label={course ? `Add to ${course}` : "Add another dish"} placeholder={course ? "Add" : "Anything else"} autoFocus={dishes.length > 0} onLeave={() => setAdding(null)}
                        onAdd={text => setDishes([...now.dishes, { ...newItem(text), ...(course ? { course } : {}) }])} />}
                </div>
              </li>
            );
          })}
        </ul>
        {isFull ? <p className="text-sm text-text-muted">This menu is full.</p>
          : <Link href={`/cookbook?for=${meal.id}`} className="mt-1 flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"><ChefHat className="h-5 w-5" aria-hidden="true" />Add from the cookbook</Link>}
      </div>
    </div>
  );
}

function PrepList({ plan, update, fresh, setHere }: Omit<PartProps, "meals"> & Pick<Saved, "fresh" | "setHere">) {
  useEffect(() => setHere("todo", false), [setHere]);
  const items = plan.todo ?? [];
  const set = (todo: PlanItem[]) => update({ ...plan, todo });
  const offerUndo = useUndo(), latest = useRef({ plan, update });
  latest.current = { plan, update };
  function remove(id: string) {
    const at = items.findIndex(i => i.id === id), item = items[at];
    if (!item) return;
    set(items.filter(i => i.id !== id));
    offerUndo(item.text, () => { const { plan: now, update: save } = latest.current; save({ ...now, todo: putBack(now.todo ?? [], item, at) }); });
  }
  return (
    <Card aria-label="Getting ready" className="p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-text">Getting ready</h2>
        {items.length > 0 && <p className="text-sm tabular-nums text-text-muted">{items.filter(i => i.done).length} of {items.length}</p>}
      </div>
      <TickList items={items.map(i => ({ ...i, fresh: fresh.has(i.id) }))} onToggle={id => set(flip(items, id))} onRename={(id, text) => set(items.map(i => i.id === id ? { ...i, text } : i))} onRemove={remove} />
      <AddBox label="Add something to do" placeholder="Add something" full={items.length >= 60} onAdd={text => set([...items, newItem(text)])} />
      <p className="mt-3 text-xs leading-relaxed text-text-muted">The list stays from week to week. The ticks clear after each Shabbos or Yom Tov.</p>
    </Card>
  );
}

