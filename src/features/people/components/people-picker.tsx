"use client";

import { useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { find, membersOf, splitHome, allergiesOf, unnamed, visitNote, whichOne, type Family, type Person } from "../lib/person";
import { firstName, householdName, kidsText } from "../lib/relations";
import { Duo } from "./face";
import { AddCircle, PersonRow, Tick } from "./person-row";

interface Several { isOn: (id: string) => boolean; onSet: (person: Person, on: boolean) => void; done: string }
/** For a meal. A household is one line, because they come together, and under it is who of them is coming. */
interface Party { of: (household: readonly Person[]) => { chosen: ReadonlySet<string>; kids: number }; onSet: (household: readonly Person[], chosen: ReadonlySet<string>, kids: number) => void; done: string }
interface Props { title: string; people?: readonly Person[]; families?: readonly Family[]; failed?: boolean; onRetry?: () => void; /** For whose house it is: the ones who had them over before come first. */ isHosts?: boolean; onNew: (name: string) => void; onClose: () => void; /** One person: tapping them picks them. */ onPick?: (person: Person) => void; /** More than one: tapping puts them on or takes them off right away. */ several?: Several; party?: Party }

/** The one way to choose people, on every page. Typing a name nobody has offers to add them. */
export function PeoplePicker({ title, people, families = [], failed, onRetry, isHosts, onNew, onClose, onPick, several, party }: Props) {
  const [words, setWords] = useState("");
  const typed = words.trim(), found = people ? find(people, words) : [], same = found.filter(p => p.name.trim().toLowerCase() === typed.toLowerCase());
  // Whoever came last is likely to come again.
  const lately = (p: Person) => isHosts ? p.going || p.lastHosted || (p.tags.includes("Host") ? "0" : "") : p.coming || p.last;
  const rows = typed ? found : [...found].sort((a, b) => lately(b).localeCompare(lately(a)) || a.name.localeCompare(b.name));
  const familyOf = (p: Person) => party || isHosts ? families.find(f => f.id === p.family) : undefined;
  /** Each household once, where the first of them would be. */
  const units = rows.filter((p, i) => !p.family || !familyOf(p) || rows.findIndex(o => o.family === p.family) === i).map(p => { const f = familyOf(p), members = f ? membersOf(people!, f) : [p]; return { members, kids: f ? unnamed(f, members.length) : 0 }; });
  function choose(p: Person) { if (several) several.onSet(p, !several.isOn(p.id)); else onPick?.(p); setWords(""); }
  const addNew = () => { if (typed) { onNew(typed); setWords(""); } };
  function enter() {
    if (same.length !== 1) return addNew();
    const p = same[0]!, unit = units.find(u => u.members.includes(p));
    if (party && unit) { const now = party.of(unit.members); if (!now.chosen.size) party.onSet(unit.members, new Set(unit.members.map(m => m.id)), unit.kids); setWords(""); }
    else if (several?.isOn(p.id)) setWords(""); else choose(p);
  }
  return (
    <ResponsiveDialog open onClose={onClose} title={title} footer={(several || party) && <Button className="w-full" onClick={onClose}>{(several ?? party)!.done}</Button>}>
      <form role="search" onSubmit={e => { e.preventDefault(); enter(); }} className="flex min-h-11 items-center gap-2 rounded-lg bg-surfaceMuted px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input data-line aria-label="Search people" placeholder={people?.length ? "Search, or type a new name" : "Type a name"} autoComplete="off" maxLength={120} enterKeyHint="done" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </form>
      {failed && !people ? <Button size="sm" variant="ghost" className="mt-3" onClick={onRetry}>Your people didn’t load. Try again</Button> : !people && <p role="status" className="py-4 text-sm text-text-muted">Loading…</p>}
      <ul className="mt-1 min-h-[40vh]">
        {typed && !same.length && <PersonRow person={{ name: `Add ${typed}` }} about="New in People" onClick={addNew} face={<AddCircle />} />}
        {party ? units.map(u => <PartyRows key={u.members[0]!.id} {...u} party={party} all={people!} />)
          : isHosts ? units.map(u => { const { adults } = splitHome(u.members), name = adults.length > 1 ? householdName(adults.map(m => m.name), 0) : u.members[0]!.name; return <PersonRow key={u.members[0]!.id} person={{ ...adults[0]!, name }} face={adults.length > 1 ? <Duo people={adults} /> : undefined} about={u.members.length > 1 ? "" : whichOne(u.members[0]!, people!)} onClick={() => choose({ ...adults[0]!, name })} />; })
          : rows.map(p => <PersonRow key={p.id} person={p} about={whichOne(p, people!)} pressed={several && several.isOn(p.id)} end={several && <Tick on={several.isOn(p.id)} />} onClick={() => choose(p)} />)}
      </ul>
    </ResponsiveDialog>
  );
}

/** One person, or a household: a tap brings everyone, and then anyone can stay home. */
function PartyRows({ members, kids, party, all }: { members: readonly Person[]; kids: number; party: Party; all: readonly Person[] }) {
  const { chosen, kids: coming } = party.of(members), { adults, named } = splitHome(members), allKids = kids + named.length, isOn = chosen.size > 0, isAlone = members.length === 1 && !kids;
  const notes = [...new Set(members.map(visitNote).filter(Boolean))].join(". "), who = adults.length > 1 && allKids ? kidsText(allKids) : "";
  const flip = (id: string) => { const next = new Set(chosen); if (!next.delete(id)) next.add(id); party.onSet(members, next, next.size ? coming : 0); };
  const name = isAlone ? members[0]!.name : householdName(adults.map(m => m.name), adults.length > 1 ? 0 : allKids);
  return <>
    <PersonRow person={{ ...adults[0]!, name }} face={adults.length > 1 ? <Duo people={adults} /> : undefined} pressed={isOn} end={<Tick on={isOn} />}
      about={notes ? <>{who && `${who}. `}<span className={members.some(allergiesOf) ? "text-destructive" : undefined}>{notes}</span></> : who || (isAlone ? whichOne(members[0]!, all) : "")}
      onClick={() => party.onSet(members, new Set(isOn ? [] : members.map(m => m.id)), isOn ? 0 : kids)} />
    {isOn && !isAlone && <li className="border-b border-line/50 pb-3 pt-2 ps-[52px]"><div role="group" aria-label={`Who is coming from ${name}`} className="flex flex-wrap gap-2">
      {[...adults, ...named].map(m => <Coming key={m.id} on={chosen.has(m.id)} onClick={() => flip(m.id)}>{firstName(m.name)}</Coming>)}
      {kids > 0 && <Coming on={coming > 0} onClick={() => party.onSet(members, chosen, coming ? 0 : kids)}>{named.length ? `${coming || kids} more ${(coming || kids) === 1 ? "kid" : "kids"}` : kidsText(coming || kids)}</Coming>}
    </div></li>}
  </>;
}
function Coming({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", on ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted line-through")}>{on && <Check className="h-4 w-4 text-brand" strokeWidth={3} aria-hidden="true" />}{children}</button>;
}
