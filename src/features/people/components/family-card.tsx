"use client";

import { useRef, useState, type ReactNode } from "react";
import { Lightbulb, Pencil } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import type { DirectoryState } from "../lib/api";
import { guesses, guessesFor, keyOf, kindTo, YOU } from "../lib/guesses";
import { kindToYou, membersOf, unnamed, yourWord, type Person } from "../lib/person";
import { firstName, kidsText, wordFor, type Gender, type Kind } from "../lib/relations";
import { GuessSheet } from "./guess-sheet";
import { PeoplePicker } from "./people-picker";
import { AddCircle, PersonRow } from "./person-row";
import { RelationSheet } from "./relation-sheet";
import { Stepper } from "./stepper";

/** The closest first. From the in-laws on, it is the wider family. */
const ORDER: readonly Kind[] = ["spouse", "parent", "stepparent", "sibling", "stepsibling", "child", "stepchild", "parentinlaw", "siblinginlaw", "childinlaw", "inlaw", "grandparent", "grandchild", "uncle", "cousin", "nephew"], CLOSEST = 7;

type Who = Pick<Person, "id" | "name" | "gender">;
type Open = { sheet: "you" | "add" | "choose" } | { sheet: "means"; ids: string[] } | { sheet: "word"; who: Who; now?: { kind: Kind | null; together: boolean } };
/** Looks like something to tap, because it is how a wrong one is fixed. */
const word = "inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section aria-label={title}><h3 className="pt-3 text-xs font-semibold text-text-muted">{title}</h3><ul>{children}</ul></section>;

/** Who someone is to you, who comes with them, and who else they are related to. */
export function FamilyCard({ person: p, directory, onOpen }: { person: Person; directory: DirectoryState; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState<Open | null>(null);
  const [isAll, setAll] = useState(false);
  const people = directory.people!, home = directory.families.find(f => f.id === p.family), household = home ? membersOf(people, home) : [], kids = home ? unnamed(home, household.length) : 0;
  const kindOf = (o: Person) => kindTo(p, o.id), with_ = household.filter(o => o.id !== p.id);
  const related = people.flatMap(o => { const kind = with_.includes(o) || o.id === p.id ? null : kindOf(o); return kind ? [{ o, at: ORDER.indexOf(kind) }] : []; }).sort((a, b) => a.at - b.at);
  const apart = related.filter(r => r.at < CLOSEST).map(r => r.o), wider = related.filter(r => r.at >= CLOSEST).map(r => r.o), isLong = wider.length > 5 && !isAll;
  const means = guessesFor(people, [p.id]), toYou = kindToYou(p) ? undefined : means.find(g => g.of === YOU && g.who === p.id), others = means.filter(g => g !== toYou);
  /** Saves it, and goes on to whatever else it means. */
  async function relate(of: string | undefined, who: Who, kind: Kind | null, gender: Gender, together: boolean) {
    const before = new Set(guesses(people).map(keyOf)), ids = [p.id, who.id];
    const next = await directory.change({ action: "relate", ties: [{ ...(of ? { of } : {}), who: { id: who.id, name: who.name }, kind, gender, together, apart: !kind && !together }] });
    if (next) setOpen(guessesFor(next.people, ids).some(g => !before.has(keyOf(g))) ? { sheet: "means", ids } : null);
    return !!next;
  }
  const asking = (who: Person): Open => { const kind = kindOf(who), together = with_.includes(who); return { sheet: "word", who, ...(kind || together ? { now: { kind, together } } : {}) }; };
  const row = (o: Person) => { const kind = kindOf(o), said = kind ? wordFor(kind, o.gender) : ""; return <PersonRow key={o.id} person={o} onClick={() => onOpen(o.id)} control={<button type="button" aria-label={`${o.name}: ${said || "how they’re related"}`} onClick={() => setOpen(asking(o))} className={word}>{said || "Add"}<Pencil className="h-3.5 w-3.5 text-brand" aria-hidden="true" /></button>} />; };
  const close = () => setOpen(null), isMarried = (o?: Who) => [p, people.find(x => x.id === o?.id)].some(x => x?.relations.some(r => r.kind === "spouse"));
  return (
    <Card aria-label="Family" className="px-4 pb-1">
      <button type="button" onClick={() => setOpen(toYou ? { sheet: "means", ids: [p.id] } : { sheet: "you" })} className="flex min-h-12 w-full items-center justify-between gap-4 border-b border-line/50 text-left text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"><span className="text-text-muted">To you</span><span className={kindToYou(p) ? "text-text" : "text-brand"}>{toYou ? `${wordFor(toYou.kind, p.gender)}?` : yourWord(p) || "Add"}<Pencil className="ms-2 inline h-3.5 w-3.5 text-brand" aria-hidden="true" /></span></button>
      {home && <Part title="They come together">{with_.map(row)}{kids > 0 && <PersonRow person={{ name: kidsText(kids) }} face={<span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{kids}</span>} onClick={() => setOpen({ sheet: "add" })} />}</Part>}
      {apart.length > 0 && <Part title="Related, invited separately">{apart.map(row)}</Part>}
      {wider.length > 0 && <Part title="In-laws and wider family">{(isLong ? wider.slice(0, 4) : wider).map(row)}</Part>}
      {isLong && <button type="button" onClick={() => setAll(true)} className="min-h-11 w-full rounded-lg text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">Show all {wider.length}</button>}
      <ul>{others.length > 0 && <PersonRow person={{ name: "Fill in the rest" }} about={others.map(g => firstName(people.find(o => o.id === g.who)!.name)).filter((n, i, all) => all.indexOf(n) === i).join(", ")} face={<span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand"><Lightbulb className="h-5 w-5" /></span>} onClick={() => setOpen({ sheet: "means", ids: [p.id] })} />}
      <PersonRow person={{ name: "Add family" }} face={<AddCircle />} onClick={() => setOpen({ sheet: "add" })} /></ul>
      {open?.sheet === "you" && <RelationSheet who={p} now={kindToYou(p) ? { kind: kindToYou(p) || null, together: false } : undefined} onClose={close} onSave={(kind, gender) => relate(undefined, p, kind, gender, false)} />}
      {open?.sheet === "means" && <GuessSheet ids={open.ids} directory={directory} onClose={close} />}
      {open?.sheet === "add" && <ResponsiveDialog open title={`${firstName(p.name)}’s family`} onClose={close} footer={<Button className="w-full" onClick={close}>Done</Button>}>
        <ul><PersonRow person={{ name: "Add someone by name" }} about="A wife, a brother, a child" face={<AddCircle />} onClick={() => setOpen({ sheet: "choose" })} /></ul>
        <div className="border-t border-line/60 pt-4"><Kids start={kids} onSave={count => directory.change({ action: "kids", id: p.id, count })} /></div>
      </ResponsiveDialog>}
      {open?.sheet === "choose" && <PeoplePicker title={`Who is related to ${firstName(p.name)}?`} people={people.filter(o => o.id !== p.id)} onClose={close} onPick={who => setOpen(asking(who))} onNew={name => setOpen({ sheet: "word", who: { id: crypto.randomUUID(), name, gender: "" } })} />}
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
