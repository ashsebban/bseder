"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { countText, type Cookbook } from "../lib/books";
import { choices, EVERYTHING, narrow, picksIn, TIMES, type By } from "../lib/find";
import { KINDS, SORTS, type Recipe, type Sort } from "../lib/recipe";
import { sectionName } from "../lib/sections";

const SORT_IDS = Object.keys(SORTS) as Sort[], timeWords = (time: number) => time === 60 ? "An hour or less" : `${time} minutes or less`;
export function SortPicker({ sort, onSort }: { sort: Sort; onSort: (sort: Sort) => void }) {
  return <Select aria-label="Sort by" className="text-sm" value={sort} onChange={e => onSort(e.target.value as Sort)}>{SORT_IDS.map(s => <option key={s} value={s}>{SORTS[s]}</option>)}</Select>;
}
/** `recipes` is everything there is to pick from. `books` are the cookbooks to choose between, and `hasOwn` says some of the dishes are theirs. */
interface Props { recipes: readonly Recipe[]; /** Of those, the ones in their own kitchen, when the rest are only in Browse. */ here?: readonly Recipe[]; books?: readonly Cookbook[]; hasOwn?: boolean; by: By; onChange: (change: Partial<By>) => void }
const whoseName = (whose: string, books: readonly Cookbook[]) => whose === "mine" ? "Written by me" : whose === "starred" ? "Starred" : books.find(b => b.id === whose)?.name;

/** One row that asks the next question: meat, then mains, then chicken. What they picked moves to the front, and a tap takes it off. */
export function Narrow({ recipes, books = [], by: asked, onChange }: Props) {
  const { by, kinds, sections, groups } = choices(recipes, asked, books), section = sectionName(by.section), whose = by.whose && whoseName(by.whose, books);
  const picks: [string, Partial<By>][] = [
    ...(whose ? [[whose, { whose: null }] as [string, Partial<By>]] : []), ...(by.kind ? [[KINDS[by.kind], { kind: null }] as [string, Partial<By>]] : []),
    ...(section ? [[section, { section: null, group: null }] as [string, Partial<By>]] : []), ...(by.group ? [[by.group, { group: null }] as [string, Partial<By>]] : []),
    ...(by.time ? [[timeWords(by.time), { time: null }] as [string, Partial<By>]] : []),
  ];
  const next: { label: string; change: Partial<By> }[] = [
    ...(section ? groups.filter(g => g.name !== by.group).map(g => ({ label: g.name, change: { group: g.name } })) : []),
    ...(!by.kind && kinds.length > 1 ? kinds.map(kind => ({ label: KINDS[kind], change: { kind } })) : []),
    ...(!section && sections.length > 1 ? sections.map(s => ({ label: s.name, change: { section: s.id, group: null } })) : []),
  ];
  if (!picks.length && !next.length) return null;
  // A new row for each question, so it starts from the front again.
  return <Chips key={picks.map(p => p[0]).join()} label="Narrow it down" value="" options={next.map(n => ({ value: n.label, label: n.label }))} onChange={label => onChange(next.find(n => n.label === label)!.change)}
    before={picks.map(([label, change]) => <button key={label} type="button" aria-label={`Take off ${label}`} onClick={() => onChange(change)} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-brand bg-brand-soft pl-4 pr-3 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">{label}<X className="h-4 w-4 text-brand" aria-hidden="true" /></button>)} />;
}

/** The same questions all at once, and the ones the row doesn't ask. Nothing changes behind it until they are done. */
export function FilterButton(props: Props) {
  const [isOpen, setOpen] = useState(false), count = picksIn(choices(props.recipes, props.by, props.books).by);
  return <>
    <button type="button" aria-label={count ? `Filters, ${count} on` : "Filters"} aria-haspopup="dialog" onClick={() => setOpen(true)} className="relative flex min-h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
      <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
      {count > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs font-bold text-onBrand">{count}</span>}
    </button>
    {isOpen && <FilterSheet {...props} onClose={() => setOpen(false)} />}
  </>;
}
function FilterSheet({ recipes, here = recipes, books = [], hasOwn, by: start, onChange, onClose }: Props & { onClose: () => void }) {
  const [asked, setAsked] = useState(start), { by, kinds, sections, groups } = choices(recipes, asked, books), count = narrow(here, by, books).length, all = narrow(recipes, by, books).length;
  const set = (change: Partial<By>) => setAsked({ ...by, ...change });
  const whose = [...(hasOwn ? [{ value: "mine", label: "Written by me" }] : []), ...(recipes.some(r => r.starred) ? [{ value: "starred", label: "Starred" }] : []), ...books.filter(b => b.recipeIds.length).map(b => ({ value: b.id, label: b.name }))];
  const part = (title: string, chips: React.ReactNode) => <div className="space-y-2"><h3 className="text-sm font-semibold text-text">{title}</h3>{chips}</div>;
  // What is picked stays in the list even when there is nothing left of it, so it can be taken off.
  const kindOptions = (Object.keys(KINDS) as (keyof typeof KINDS)[]).filter(k => kinds.includes(k) || k === by.kind), section = sectionName(by.section);
  const sectionOptions = [...sections.map(s => ({ value: s.id, label: s.name })), ...(section && !sections.some(s => s.id === by.section) ? [{ value: by.section!, label: section }] : [])];
  return (
    <ResponsiveDialog open onClose={onClose} title="Filters" footer={<div className="flex gap-2">
      <Button variant="secondary" disabled={!picksIn(by) && by.sort === EVERYTHING.sort} onClick={() => setAsked(EVERYTHING)}>Clear</Button>
      <Button className="flex-1" onClick={() => { onChange(by); onClose(); }}>{count ? `Show ${countText(count)}` : all ? `Show ${countText(all)} in Browse` : "Nothing fits all of that"}</Button></div>}>
      <div className="space-y-5">
        {part("Kind", <Chips wrap label="Kind" value={by.kind ?? ""} options={[{ value: "", label: "Any" }, ...kindOptions.map(k => ({ value: k, label: KINDS[k] }))]} onChange={k => set({ kind: (k || null) as By["kind"] })} />)}
        {part("What", <Chips wrap label="What" value={by.section ?? ""} options={[{ value: "", label: "Anything" }, ...sectionOptions]} onChange={s => set({ section: s || null, group: null })} />)}
        {section && (groups.length > 0 || by.group) && part(section, <Chips wrap label={section} value={by.group ?? ""} options={[{ value: "", label: "All" }, ...(groups.length ? groups.map(g => g.name) : [by.group!]).map(g => ({ value: g, label: g }))]} onChange={g => set({ group: g || null })} />)}
        {part("Ready in", <Chips wrap label="Ready in" value={String(by.time ?? "")} options={[{ value: "", label: "Any time" }, ...TIMES.map(t => ({ value: String(t), label: timeWords(t) }))]} onChange={t => set({ time: Number(t) || null })} />)}
        {whose.length > 1 && part("From", <Chips wrap label="From" value={by.whose ?? ""} options={[{ value: "", label: "Anywhere" }, ...whose]} onChange={w => set({ whose: w || null })} />)}
        {part("Show first", <Chips wrap label="Show first" value={by.sort} options={SORT_IDS.map(s => ({ value: s, label: SORTS[s] }))} onChange={sort => set({ sort })} />)}
      </div>
    </ResponsiveDialog>
  );
}
