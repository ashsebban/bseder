"use client";

import { useRef, useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import type { DirectoryState } from "../lib/api";
import { membersOf, unnamed, yourWord, type Person } from "../lib/person";
import { firstName, kidsText, wordFor, type Gender, type Kind } from "../lib/relations";
import { PeoplePicker } from "./people-picker";
import { AddCircle, PersonRow } from "./person-row";
import { RelationSheet } from "./relation-sheet";
import { Stepper } from "./stepper";

type Who = Pick<Person, "id" | "name" | "gender">;
type Open = { sheet: "you" | "add" | "choose" } | { sheet: "word"; who: Who; now?: { kind: Kind | null; together: boolean } };
const word = "min-h-11 rounded-lg px-1 text-sm text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section aria-label={title}><h3 className="pt-3 text-xs font-semibold text-text-muted">{title}</h3><ul>{children}</ul></section>;

/** Who someone is to you, who comes with them, and who else they are related to. */
export function FamilyCard({ person: p, directory, onOpen }: { person: Person; directory: DirectoryState; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState<Open | null>(null);
  const people = directory.people!, home = directory.families.find(f => f.id === p.family), household = home ? membersOf(people, home) : [], kids = home ? unnamed(home, household.length) : 0;
  const kindOf = (o: Person) => p.relations.find(r => r.id === o.id)?.kind ?? null, with_ = household.filter(o => o.id !== p.id);
  const apart = p.relations.flatMap(r => { const o = people.find(x => x.id === r.id); return o && !with_.includes(o) ? [o] : []; });
  const relate = async (of: string | undefined, who: Who, kind: Kind | null, gender: Gender, together: boolean) => !!await directory.change({ action: "relate", ...(of ? { of } : {}), who: { id: who.id, name: who.name }, kind, gender, together });
  const row = (o: Person) => { const kind = kindOf(o), said = kind ? wordFor(kind, o.gender) : ""; return <PersonRow key={o.id} person={o} onClick={() => onOpen(o.id)} control={<button type="button" aria-label={`${o.name}: ${said || "how they’re related"}`} onClick={() => setOpen({ sheet: "word", who: o, now: { kind, together: with_.includes(o) } })} className={said ? word : word + " font-semibold text-brand"}>{said || "Add"}</button>} />; };
  const close = () => setOpen(null), isMarried = (o?: Who) => [p, people.find(x => x.id === o?.id)].some(x => x?.relations.some(r => r.kind === "spouse"));
  return (
    <Card aria-label="Family" className="px-4 pb-1">
      <button type="button" onClick={() => setOpen({ sheet: "you" })} className="flex min-h-12 w-full items-center justify-between gap-4 border-b border-line/50 text-left text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"><span className="text-text-muted">To you</span><span className={p.toYou ? "text-text" : "text-brand"}>{yourWord(p) || "Add"}</span></button>
      {home && <Part title="They come together">{with_.map(row)}{kids > 0 && <PersonRow person={{ name: kidsText(kids) }} face={<span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{kids}</span>} onClick={() => setOpen({ sheet: "add" })} />}</Part>}
      {apart.length > 0 && <Part title="Related, invited separately">{apart.map(row)}</Part>}
      <ul><PersonRow person={{ name: "Add family" }} face={<AddCircle />} onClick={() => setOpen({ sheet: "add" })} /></ul>
      {open?.sheet === "you" && <RelationSheet who={p} now={p.toYou ? { kind: p.toYou, together: false } : undefined} onClose={close} onSave={(kind, gender) => relate(undefined, p, kind, gender, false)} />}
      {open?.sheet === "add" && <ResponsiveDialog open title={`${firstName(p.name)}’s family`} onClose={close} footer={<Button className="w-full" onClick={close}>Done</Button>}>
        <ul><PersonRow person={{ name: "Add someone by name" }} about="A wife, a brother, a child" face={<AddCircle />} onClick={() => setOpen({ sheet: "choose" })} /></ul>
        <div className="border-t border-line/60 pt-4"><Kids start={kids} onSave={count => directory.change({ action: "kids", id: p.id, count })} /></div>
      </ResponsiveDialog>}
      {open?.sheet === "choose" && <PeoplePicker title={`Who is related to ${firstName(p.name)}?`} people={people.filter(o => o.id !== p.id && !with_.includes(o) && !apart.includes(o))} onClose={close} onPick={who => setOpen({ sheet: "word", who })} onNew={name => setOpen({ sheet: "word", who: { id: crypto.randomUUID(), name, gender: "" } })} />}
      {open?.sheet === "word" && <RelationSheet key={open.who.id} who={open.who} of={p} now={open.now} isMarried={open.now?.kind !== "spouse" && isMarried(open.who)} onClose={close} onSave={(kind, gender, together) => relate(p.id, open.who, kind, gender, together)} />}
    </Card>
  );
}

/** Shows the new number at once, and saves the taps in order. */
function Kids({ start, onSave }: { start: number; onSave: (count: number) => Promise<unknown> }) {
  const [count, setCount] = useState(start);
  const [failed, setFailed] = useState(false);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  function set(n: number) { setCount(n); saving.current = saving.current.then(async () => setFailed(!await onSave(n))); }
  return <><Stepper label="Kids" hint="Only how many. No need to add each one." value={count} min={0} max={20} onChange={set} />{failed && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}</>;
}
