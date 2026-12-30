"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { SegmentedTabs } from "@/components/ui/tabs";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { changePlan } from "@/features/cookbook/lib/api";
import { headcount, mealIn, theirs, withMeal, type Meal } from "@/features/shabbos/lib/plan";
import { cn } from "@/lib/cn";
import { inviteLink } from "../lib/invite";
import { isHost, membersOf, setParty, unnamed, type Family, type Person } from "../lib/person";
import { PersonRow, Tick } from "./person-row";
import { Stepper } from "./stepper";

interface Props { /** From one person's card, it can be the other way too: eating at theirs. */ host?: Person; /** A family, or everyone with a tag. */ people: readonly Person[]; /** And how many come along who don't have a card. */ more?: number; date: string; meals: Meal[]; onClose: () => void; onDone: () => void }

/** Someone and whoever comes with them, for the sheet. */
export function withHome(p: Person, people: readonly Person[], families: readonly Family[]) {
  const home = families.find(f => f.id === p.family), members = home ? membersOf(people, home) : [];
  return { host: p, people: [p, ...members.filter(m => m.id !== p.id)], more: home ? unnamed(home, members.length) : 0 };
}

/** Puts people on one of this week's meals, with whoever comes along. */
export function MealSheet({ host, people: everyone, more = 0, date, meals, onClose, onDone }: Props) {
  const [isOut, setOut] = useState(() => !!host && isHost(host));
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
        const now = mealIn(plan, mealId);
        if (isOut && host) { total = 1; return withMeal(plan, { ...now, host: { id: host.id, name: host.name } }); }
        const guests = setParty(now.guests, host ? everyone : picked, coming, host ? others : others || null);
        total = guests.length > 60 ? 0 : headcount(guests);
        return total ? withMeal(plan, { ...now, host: undefined, guests }) : plan;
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
        <p role="status" className="text-base text-text">{isOut && host ? `${meal?.label} is at ${theirs(host.name)}.` : <>{picked.length > 3 ? `${count} people` : picked.map(p => p.name).join(", ")} {count === 1 ? "is" : "are"} on {meal?.label}. That makes {added.total} {added.total === 1 ? "guest" : "guests"}. Beseder doesn’t tell them, so let them know.</>}</p>
        {!isOut && host && <a href={inviteLink(picked, meal?.label ?? "Shabbos", count > 1)} className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand px-3 text-base font-semibold text-onBrand"><MessageCircle className="h-5 w-5" aria-hidden="true" />Text an invite</a>}
        <Link href={`/shabbos?show=meals&meal=${mealId}`} className={cn("flex min-h-12 items-center justify-center rounded-lg px-3 text-base font-semibold", !isOut && host ? "border border-line text-text" : "bg-brand text-onBrand")}>See the meal</Link>
      </div>
    </ResponsiveDialog>
  );
  return (
    <ResponsiveDialog open onClose={onClose} title={host ? "Shabbos" : "Add to a meal"} footer={<>
      {(state === "failed" || state === "full") && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{state === "full" ? "That meal’s list is full." : "That didn’t save. Try again."}</p>}
      <Button className="w-full" disabled={!meal || !(isOut || picked.length) || state === "saving"} onClick={add}>{state === "saving" ? "Adding…" : isOut ? "Eat there" : count > 1 ? `Add ${count} people` : "Add"}</Button>
    </>}>
      {host && <SegmentedTabs className="mb-4 flex w-full [&>button]:flex-1" value={isOut ? "out" : "in"} onValueChange={v => setOut(v === "out")} options={[{ value: "in", label: "They’re coming" }, { value: "out", label: "You’re going" }]} />}
      <Chips label="Which meal?" value={mealId} onChange={setMealId} options={meals.map(m => ({ value: m.id, label: m.label }))} />
      {!isOut && <fieldset className="mt-4">
        <legend className="sr-only">Who’s coming?</legend>
        {everyone.length > 1 && <ul>{everyone.map(p => { const on = coming.has(p.id); return <PersonRow key={p.id} person={p} pressed={on} end={<Tick on={on} />} onClick={() => { const next = new Set(coming); if (on) next.delete(p.id); else next.add(p.id); setComing(next); }} />; })}</ul>}
        <div className="mt-3"><Stepper label="More with them" hint="Such as children" value={others} min={0} max={30} onChange={setOthers} /></div>
      </fieldset>}
    </ResponsiveDialog>
  );
}
