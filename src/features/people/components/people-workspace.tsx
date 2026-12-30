"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { PageHeader } from "@/components/ui/page-bar";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { useUndo } from "@/components/ui/toast";
import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { nextPlan } from "@/features/shabbos/lib/coming";
import { dayText } from "@/lib/date";
import { useDirectory } from "../lib/api";
import { allTags, blank, cardOf, comingText, find, membersOf, named, tagsOf, type Card as Written, type Directory, type Person } from "../lib/person";
import { Face } from "./face";
import { PersonForm } from "./person-form";
import { PersonView } from "./person-view";
import { TagPicker } from "./tag-picker";

/** In the address, so Back and reloading work. A chavrusa or a meal can lead here too. */
interface Place { who: string | null; chavrusa: string | null; edit: boolean; meal: string | null }
const NOWHERE: Place = { who: null, chavrusa: null, edit: false, meal: null };
function placeNow(): Place {
  const asked = new URLSearchParams(window.location.search);
  return { who: asked.get("who"), chavrusa: asked.get("chavrusa"), edit: asked.get("edit") === "1", meal: asked.get("meal") };
}

export function PeopleWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  const directory = useDirectory(), { people, families, change } = directory;
  const [place, setPlace] = useState(NOWHERE);
  const [words, setWords] = useState("");
  const [tag, setTag] = useState("");
  const [isAdding, setAdding] = useState(false);
  const offerUndo = useUndo();
  useEffect(() => {
    const read = () => setPlace(placeNow());
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const plan = useMemo(() => people && nextPlan(new Date(), preferences), [people, preferences]);
  function go(to: Partial<Place>, isReplacing = false) {
    const next = { ...NOWHERE, ...to }, query = new URLSearchParams();
    if (next.who) query.set("who", next.who);
    if (next.edit) query.set("edit", "1");
    if (next.meal) query.set("meal", next.meal);
    const address = window.location.pathname + (query.size ? `?${query}` : "");
    if (isReplacing) window.history.replaceState(null, "", address); else window.history.pushState(null, "", address);
    setPlace(next);
    window.scrollTo(0, 0);
  }
  const person = people?.find(p => p.id === place.who || p.also.includes(place.who ?? "") || p.learning.some(l => l.id === place.chavrusa));
  const tags = people ? allTags(people) : [], ownTags = [...new Set(people?.flatMap(p => p.tags))].sort();

  async function remove(p: Person) {
    const family = families.find(f => f.id === p.family), members = family ? membersOf(people!, family).map(({ id, name }) => ({ id, name })) : [];
    if (!await change({ action: "remove", id: p.id })) return false;
    go({}, true);
    if (!p.learning.length && !p.shares) offerUndo(p.name, async () => {
      if (await change({ action: "save", card: cardOf(p) }) && family) await change({ action: "family", family, members });
    });
    return true;
  }
  if (person && plan && place.edit) return <PersonForm key={person.id} person={person} usedTags={ownTags} onClose={() => go({ who: person.id, meal: place.meal }, true)} onRemove={() => remove(person)}
    onSave={async card => { if (!await change({ action: "save", card })) return false; go({ who: person.id, meal: place.meal }, true); return true; }} />;
  if (person && plan) return <PersonView key={person.id} person={person} directory={directory} plan={plan} onEdit={() => go({ who: person.id, meal: place.meal, edit: true })} onOpen={id => go({ who: id })}
    back={place.meal ? { label: "Back to the meal", href: `/shabbos?show=meals&meal=${place.meal}` } : { label: "Back to people", onClick: () => go({}) }} />;

  const shown = people ? find(people, families, words).filter(p => !tag || tagsOf(p).includes(tag)) : [];
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="People">{!!people?.length && <Button size="sm" variant="secondary" className="gap-1" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden="true" />New</Button>}</PageHeader>
      {!people ? (directory.failed
        ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your people didn’t load.</p><Button size="sm" variant="secondary" onClick={directory.load}>Try again</Button></Card>
        : <p role="status" className="py-6 text-sm text-text-muted">Loading…</p>) : !people.length ? (
        <div className="space-y-5 px-2 py-8 text-center">
          <div className="flex justify-center -space-x-3">{["Dovid Katz", "Miriam Levy", "Sam Gold"].map(name => <span key={name}><Face person={{ name, photo: "", avatar: null, joined: false }} size="lg" /></span>)}</div>
          <div className="space-y-2"><h2 className="text-2xl font-bold text-text">Everyone in your life, in one place</h2>
            <p className="mx-auto max-w-sm text-base text-text-muted">Chavrusas, Shabbos guests and whoever you share a plan with show up here by themselves. Add anyone else, and keep their allergies, family and notes. Only you see it.</p></div>
          <Button className="w-full max-w-xs" onClick={() => setAdding(true)}>Add someone</Button>
        </div>
      ) : <>
        <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand"><Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          <input type="search" aria-label="Search people" placeholder="Name, tag or note" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" /></label>
        {tags.length > 0 && <Chips label="Which people" value={tag} onChange={setTag} options={[{ value: "", label: "Everyone", count: people.length }, ...tags.map(t => ({ value: t.tag, label: t.tag, count: t.count }))]} />}
        {shown.length ? <Card><ul className="divide-y divide-line/60">{shown.map(p => <li key={p.id}><Row p={p} directory={{ people, families }} thisWeek={plan?.date} onOpen={() => go({ who: p.id })} /></li>)}</ul></Card>
          : <p className="py-4 text-sm text-text-muted">Nobody matches that.</p>}
      </>}
      {isAdding && <NewPerson people={people ?? []} usedTags={ownTags} onClose={() => setAdding(false)} onOpen={id => { setAdding(false); go({ who: id }); }} onSave={async card => !!await change({ action: "save", card })} />}
    </div>
  );
}

function Row({ p, directory, thisWeek, onOpen }: { p: Person; directory: Directory; thisWeek?: string; onOpen: () => void }) {
  const family = directory.families.find(f => f.id === p.family), learning = p.learning.find(l => !l.finished), came = [p.last, p.visited].sort().at(-1);
  const doing = [learning && `Learning ${learning.subject}`, p.coming && `Coming ${comingText(p.coming, thisWeek)}`].filter(Boolean).join(" · ");
  const quiet = [p.shares && "Shares your plan", family && family.size > 1 && `${family.name}, ${family.size}`, ...p.tags, !doing && !p.tags.length && came && `Last came ${dayText(came, "brief")}`].filter(Boolean).join(" · ");
  return (
    <button type="button" onClick={onOpen} className="flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
      <Face person={p} />
      <span className="min-w-0 flex-1"><span className="block break-words text-base font-bold leading-snug text-text">{p.name}</span>
        {doing && <span className="block break-words text-sm font-semibold text-info">{doing}</span>}
        {quiet && <span className="block truncate text-sm text-text-muted">{quiet}</span>}</span>
      {p.allergies && <span className="shrink-0 rounded-full bg-destructive-soft px-2 py-0.5 text-xs font-semibold text-destructive">Allergies</span>}
    </button>
  );
}

function NewPerson({ people, usedTags, onSave, onOpen, onClose }: { people: readonly Person[]; usedTags: string[]; onSave: (card: Written) => Promise<boolean>; onOpen: (id: string) => void; onClose: () => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [name, setName] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const same = named(people, name);
  async function save() {
    if (!name.trim() || state === "saving") return;
    setState("saving");
    if (await onSave({ ...blank(id, name.trim()), tags })) onOpen(id); else setState("failed");
  }
  return (
    <ResponsiveDialog open onClose={onClose} title="New person" footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <Button className="w-full" disabled={!name.trim() || state === "saving"} onClick={save}>{state === "saving" ? "Adding…" : "Add"}</Button>
    </>}>
      <div className="space-y-5">
        <form onSubmit={e => { e.preventDefault(); void save(); }}><label className="block text-sm font-semibold text-text">Name<input autoComplete="off" maxLength={120} enterKeyHint="done" value={name} onChange={e => setName(e.target.value)} className="mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-text focus:outline-none focus:ring-2 focus:ring-brand" /></label></form>
        {same && <button type="button" onClick={() => onOpen(same.id)} className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-line px-3 text-left text-sm text-text"><Face person={same} size="sm" /><span className="min-w-0 flex-1">{same.name} is already here</span><span className="font-semibold text-brand">Open</span></button>}
        <TagPicker value={tags} used={usedTags} onChange={setTags} />
      </div>
    </ResponsiveDialog>
  );
}
