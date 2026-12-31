"use client";

import { useEffect, useMemo, useState } from "react";
import { Flame, Pencil, Phone, Plus, Search, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chips } from "@/components/ui/chips";
import { PageHeader } from "@/components/ui/page-bar";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { SwipeAction } from "@/components/ui/swipe";
import { useUndo } from "@/components/ui/toast";
import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { nextPlan } from "@/features/shabbos/lib/coming";
import { useDirectory } from "../lib/api";
import { allTags, blank, cardOf, find, membersOf, groupsOf, named, rowTag, unnamed, whichOne, type Card as Written, type Person } from "../lib/person";
import { isGiven } from "../lib/tags";
import { Face } from "./face";
import { PersonForm } from "./person-form";
import { PersonView } from "./person-view";
import { FamilyOffer } from "./family-offer";
import { MealSheet, withHome } from "./meal-sheet";
import { PeoplePicker } from "./people-picker";
import { PersonRow } from "./person-row";
import { Tag, tagIcon } from "./tag-icon";
import { Tags } from "./tag-sheet";

/** In the address, so Back and reloading work. A chavrusa or a meal can lead here too. */
interface Place { who: string | null; chavrusa: string | null; edit: boolean; meal: string | null }
const NOWHERE: Place = { who: null, chavrusa: null, edit: false, meal: null };
function placeNow(): Place {
  const asked = new URLSearchParams(window.location.search);
  return { who: asked.get("who"), chavrusa: asked.get("chavrusa"), edit: asked.get("edit") === "1", meal: asked.get("meal") };
}

/** Until there are more than fit on a phone, looking is quicker than searching. */
const MANY = 10;

export function PeopleWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  const directory = useDirectory(), { people, families, change } = directory;
  const [place, setPlace] = useState(NOWHERE);
  const [words, setWords] = useState("");
  const [tag, setTag] = useState("");
  const [isAdding, setAdding] = useState(false);
  /** What is open for a tag: choosing one, putting people on it, or taking them all to a meal. */
  const [tagging, setTagging] = useState<"choose" | "people" | "meal" | null>(null);
  /** Swiped to a meal from the list. */
  const [toMeal, setToMeal] = useState<Person | null>(null);
  const [problem, setProblem] = useState("");
  /** An offer they closed. It asks again next time, not each time they come back to the list. */
  const [later, setLater] = useState("");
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
    const family = families.find(f => f.id === p.family), kids = family ? unnamed(family, membersOf(people!, family).length) : 0;
    // Everyone who is something to them, or lives with them.
    const ties = people!.filter(o => o.id !== p.id && (p.relations.some(r => r.id === o.id) || (family && o.family === p.family))).map(o => ({ who: { id: o.id, name: o.name }, gender: o.gender, kind: p.relations.find(r => r.id === o.id)?.kind ?? null, together: !!family && o.family === p.family }));
    if (!await change({ action: "remove", id: p.id })) return false;
    if (place.who) go({}, true);
    if (!p.learning.length && !p.link) offerUndo(p.name, async () => {
      if (!await change({ action: "save", card: cardOf(p) })) return;
      const back = [...(p.toYou ? [{ who: { id: p.id, name: p.name }, kind: p.toYou, gender: p.gender, together: false }] : []), ...ties.map(tie => ({ of: p.id, ...tie }))];
      if (back.length) await change({ action: "relate", ties: back });
      if (kids) await change({ action: "kids", id: p.id, count: kids });
    });
    return true;
  }
  /** On a swipe. Whoever is here because you learn or share a plan can't be removed, only changed. */
  const actionsFor = (p: Person): SwipeAction[] => {
    const number = p.phone.replace(/[^\d+]/g, "");
    return [...(number ? [{ label: "Call", icon: Phone, href: `tel:${number}` }] : []), { label: "Shabbos", icon: Flame, onClick: () => setToMeal(p) },
      p.learning.length || p.link ? { label: "Edit", icon: Pencil, onClick: () => go({ who: p.id, edit: true }) } : { label: "Remove", icon: Trash2, isDanger: true, onClick: async () => setProblem(await remove(p) ? "" : `${p.name} wasn’t removed. Try again.`) }];
  };
  if (person && plan && place.edit) return <PersonForm key={person.id} person={person} usedTags={ownTags} onClose={() => go({ who: person.id, meal: place.meal }, true)} onRemove={() => remove(person)}
    onSave={async card => { if (!await change({ action: "save", card })) return false; go({ who: person.id, meal: place.meal }, true); return true; }} />;
  if (person && plan) return <PersonView key={person.id} person={person} directory={directory} plan={plan} onEdit={() => go({ who: person.id, meal: place.meal, edit: true })} onOpen={id => go({ who: id })}
    back={place.meal ? { label: "Back to the meal", href: `/shabbos?show=meals&meal=${place.meal}` } : { label: "Back to people", onClick: () => go({}) }} />;

  const shown = people ? find(people, words).filter(p => !tag || groupsOf(p).includes(tag)) : [];
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="People">{!!people?.length && <Button size="sm" variant="secondary" className="gap-1" onClick={() => setAdding(true)}><Plus className="h-4 w-4" aria-hidden="true" />New</Button>}</PageHeader>
      {!people ? (directory.failed
        ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>Your people didn’t load.</p><Button size="sm" variant="secondary" onClick={directory.load}>Try again</Button></Card>
        : <p role="status" className="py-6 text-sm text-text-muted">Loading…</p>) : !people.length ? (
        <div className="space-y-5 px-2 py-8 text-center">
          <div className="flex justify-center -space-x-3">{["Dovid Katz", "Miriam Levy", "Sam Gold"].map(name => <span key={name} className="rounded-full border-2 border-canvas"><Face person={{ name }} size="lg" /></span>)}</div>
          <div className="space-y-2"><h2 className="text-2xl font-bold text-text">Everyone in your life, in one place</h2>
            <p className="mx-auto max-w-sm text-base text-text-muted">Chavrusas, guests, hosts and whoever you share a plan with show up here by themselves. Add anyone else, and keep their allergies, family and notes. Your notes stay yours.</p></div>
          <Button className="w-full max-w-xs" onClick={() => setAdding(true)}>Add someone</Button>
        </div>
      ) : <>
        {people.length > MANY && <label className="flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand"><Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          <input data-line type="search" aria-label="Search people" placeholder="Name, tag or note" value={words} onChange={e => setWords(e.target.value)} className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" /></label>}
        <Chips label="Which people" value={tag} onChange={setTag} options={[{ value: "", label: "Everyone" }, ...(tag && !tags.some(t => t.tag === tag) ? [{ tag }] : []).concat(tags).map(t => ({ value: t.tag, label: t.tag, icon: tagIcon(t.tag) }))]}
          after={<button type="button" onClick={() => setTagging("choose")} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-dashed border-line-strong px-4 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"><Plus className="h-4 w-4" aria-hidden="true" />Tag people</button>} />
        {tag && <div className="flex gap-2">
          {!isGiven(tag) && <Button size="sm" variant="secondary" className="flex-1 gap-1.5" onClick={() => setTagging("people")}><UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />{shown.length ? "Add or remove" : "Add people"}</Button>}
          {shown.length > 0 && <Button size="sm" variant="secondary" className="flex-1 gap-1.5" onClick={() => setTagging("meal")}><Flame className="h-4 w-4 shrink-0" aria-hidden="true" />{shown.length > 1 ? "All to a meal" : "Add to a meal"}</Button>}
        </div>}
        {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
        {shown.length ? <Card className="overflow-hidden"><ul className="px-4">{shown.map(p => { const t = tag ? undefined : rowTag(p); return <PersonRow key={p.id} actions={actionsFor(p)} person={p} about={whichOne(p, people)} onClick={() => go({ who: p.id })} end={t && <Tag>{t}</Tag>} />; })}</ul></Card>
          : <p className="py-4 text-sm text-text-muted">{tag && !words ? `Nobody has ${tag} yet.` : "Nobody matches that."}</p>}
      </>}
      {people && tagging === "choose" && <ResponsiveDialog open title="Which tag?" onClose={() => setTagging(null)}><Tags value={[]} used={ownTags} onSet={t => { setTag(t); setWords(""); setTagging("people"); }} /></ResponsiveDialog>}
      {people && tagging === "people" && <TagPeople key={tag} tag={tag} people={people} onClose={() => setTagging(null)} onNew={name => change({ action: "save", card: { ...blank(crypto.randomUUID(), name), tags: [tag] } })} onSet={async (ids, on) => !!await change({ action: "tag", tag, ids, on })} />}
      {plan && tagging === "meal" && <MealSheet people={shown} date={plan.date} meals={plan.meals} onClose={() => setTagging(null)} onDone={directory.load} />}
      {plan && toMeal && <MealSheet {...withHome(toMeal, people!, families)} date={plan.date} meals={plan.meals} onClose={() => setToMeal(null)} onDone={directory.load} />}
      {directory.offer && !place.who && later !== directory.offer.id && <FamilyOffer key={directory.offer.id} offer={directory.offer} onAnswer={directory.change} onLater={() => setLater(directory.offer!.id)} />}
      {isAdding && <NewPerson people={people ?? []} usedTags={ownTags} onClose={() => setAdding(false)} onOpen={id => { setAdding(false); go({ who: id }); }} onSave={async card => !!await change({ action: "save", card })} />}
    </div>
  );
}

/** Puts one tag on as many people as you like. A tick shows at once, and goes back if it didn't save. */
function TagPeople({ tag, people, onSet, onNew, onClose }: { tag: string; people: readonly Person[]; onSet: (ids: string[], on: boolean) => Promise<boolean>; onNew: (name: string) => void; onClose: () => void }) {
  const [tapped, setTapped] = useState<ReadonlyMap<string, boolean>>(new Map());
  const isOn = (id: string) => tapped.get(id) ?? !!people.find(p => p.id === id)?.tags.includes(tag), count = people.filter(p => isOn(p.id)).length;
  const mark = (id: string, on: boolean) => setTapped(now => new Map([...now, [id, on]]));
  return <PeoplePicker title={`Who gets “${tag}”?`} people={people} onClose={onClose} onNew={onNew}
    several={{ isOn, done: count ? `Done, ${count} ${count === 1 ? "person" : "people"}` : "Done", onSet: async (p, on) => { mark(p.id, on); if (!await onSet([p.id], on)) mark(p.id, !on); } }} />;
}

const field = "mt-1 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
function NewPerson({ people, usedTags, onSave, onOpen, onClose }: { people: readonly Person[]; usedTags: string[]; onSave: (card: Written) => Promise<boolean>; onOpen: (id: string) => void; onClose: () => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [city, setCity] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const same = named(people, name);
  async function save() {
    if (!name.trim() || state === "saving") return;
    setState("saving");
    if (await onSave({ ...blank(id, name.trim()), phone, city, tags })) onOpen(id); else setState("failed");
  }
  return (
    <ResponsiveDialog open onClose={onClose} title="New person" footer={<>
      {state === "failed" && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">That didn’t save. Try again.</p>}
      <Button className="w-full" disabled={!name.trim() || state === "saving"} onClick={save}>{state === "saving" ? "Adding…" : "Add"}</Button>
    </>}>
      <div className="space-y-5">
        <form className="grid grid-cols-2 gap-3" onSubmit={e => { e.preventDefault(); void save(); }}>
          <label className="col-span-2 block text-sm font-semibold text-text">Name<input autoComplete="off" maxLength={120} enterKeyHint="done" value={name} onChange={e => setName(e.target.value)} className={field} /></label>
          <label className="block text-sm font-semibold text-text">Phone<input type="tel" autoComplete="off" maxLength={40} value={phone} onChange={e => setPhone(e.target.value)} className={field} /></label>
          <label className="block text-sm font-semibold text-text">City<input autoComplete="off" maxLength={80} placeholder="Brooklyn, NY" value={city} onChange={e => setCity(e.target.value)} className={field} /></label>
          <button type="submit" hidden />
        </form>
        {same && <button type="button" onClick={() => onOpen(same.id)} className="flex min-h-12 w-full items-center gap-3 rounded-lg border border-line px-3 text-left text-sm text-text"><Face person={same} size="sm" /><span className="min-w-0 flex-1">{same.name} is already here</span><span className="font-semibold text-brand">Open</span></button>}
        <Tags value={tags} used={usedTags} onSet={(tag, on) => setTags(on ? [...tags, tag] : tags.filter(t => t !== tag))} />
      </div>
    </ResponsiveDialog>
  );
}
