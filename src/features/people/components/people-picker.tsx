"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { find, visitNote, membersOf, unnamed, whichOne, type Family, type Person } from "../lib/person";
import { Duo } from "./face";
import { AddCircle, PersonRow, Tick } from "./person-row";

interface Several { isOn: (id: string) => boolean; /** Tapped: they are on it now, or off. `others` is how many of a family have no card. */ onSet: (people: Person[], on: boolean, others: number) => void; done: string; /** Say what to know about having them over. */ isMeal?: boolean }
interface Props { title: string; people?: readonly Person[]; families?: readonly Family[]; failed?: boolean; onRetry?: () => void; /** For whose house it is: the ones who had them over before come first. */ isHosts?: boolean; onNew: (name: string) => void; onClose: () => void; /** One person: tapping them picks them. */ onPick?: (person: Person) => void; /** More than one: tapping puts them on or takes them off right away. */ several?: Several }

/** The one way to choose people, on every page. Typing a name nobody has offers to add them. */
export function PeoplePicker({ title, people, families = [], failed, onRetry, isHosts, onNew, onClose, onPick, several }: Props) {
  const [words, setWords] = useState("");
  const typed = words.trim(), found = people ? find(people, families, words) : [];
  // Whoever came last is likely to come again.
  const lately = (p: Person) => isHosts ? p.going || p.lastHosted : p.coming || p.last;
  const rows = typed ? found : [...found].sort((a, b) => lately(b).localeCompare(lately(a)) || a.name.localeCompare(b.name));
  const groups = several && people ? families.filter(f => f.size > 1 && (!typed || `${f.name} ${membersOf(people, f).map(m => m.name).join(" ")}`.toLowerCase().includes(typed.toLowerCase()))) : [];
  const isKnown = found.some(p => p.name.trim().toLowerCase() === typed.toLowerCase());
  function choose(p: Person) { if (several) several.onSet([p], !several.isOn(p.id), 0); else onPick?.(p); setWords(""); }
  const addNew = () => { if (typed) { onNew(typed); setWords(""); } };
  return (
    <ResponsiveDialog open onClose={onClose} title={title} footer={several && <Button className="w-full" onClick={onClose}>{several.done}</Button>}>
      <form role="search" onSubmit={e => { e.preventDefault(); const same = found.filter(p => p.name.trim().toLowerCase() === typed.toLowerCase()); if (same.length === 1) { if (!several?.isOn(same[0]!.id)) choose(same[0]!); else setWords(""); } else if (typed) addNew(); }}
        className="flex min-h-11 items-center gap-2 rounded-lg bg-surfaceMuted px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input data-line aria-label="Search people" placeholder={people?.length ? "Search, or type a new name" : "Type a name"} autoComplete="off" maxLength={120} enterKeyHint="done" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </form>
      {failed && !people ? <Button size="sm" variant="ghost" className="mt-3" onClick={onRetry}>Your people didn’t load. Try again</Button> : !people && <p role="status" className="py-4 text-sm text-text-muted">Loading…</p>}
      <ul className="mt-1 min-h-[40vh]">
        {typed && !isKnown && <PersonRow person={{ name: `Add ${typed}` }} about="New in People" onClick={addNew} face={<AddCircle />} />}
        {groups.map(f => {
          const members = membersOf(people!, f), on = members.every(m => several!.isOn(m.id)), more = unnamed(f, members.length);
          return <PersonRow key={f.id} person={{ name: f.name }} about={`All ${f.size}`} pressed={on} end={<Tick on={on} />} face={<Duo people={members} />} onClick={() => several!.onSet(members, !on, more)} />;
        })}
        {rows.map(p => <PersonRow key={p.id} person={p} about={several?.isMeal && visitNote(p) || whichOne(p, people!)} warn={!!several?.isMeal && !!p.allergies} pressed={several && several.isOn(p.id)} end={several && <Tick on={several.isOn(p.id)} />} onClick={() => choose(p)} />)}
      </ul>
    </ResponsiveDialog>
  );
}
