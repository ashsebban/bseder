"use client";

import { X } from "lucide-react";
import { Chips } from "@/components/ui/chips";
import { Select } from "@/components/ui/select";
import { choices, type By } from "../lib/find";
import { KINDS, SORTS, type Kind, type Recipe, type Sort } from "../lib/recipe";
import { sectionName } from "../lib/sections";

export function SortPicker({ sort, onSort }: { sort: Sort; onSort: (sort: Sort) => void }) {
  return <Select aria-label="Sort by" className="text-sm" value={sort} onChange={e => onSort(e.target.value as Sort)}>{(Object.keys(SORTS) as Sort[]).map(s => <option key={s} value={s}>{SORTS[s]}</option>)}</Select>;
}

/**
 * Meat, then Mains, then Chicken. The same two rows wherever there are dishes to look through: the first asks what kind, and the second always
 * asks the next question. `recipes` is everything there is to pick from.
 */
export function Narrow({ recipes, by, onChange }: { recipes: readonly Recipe[]; by: By; onChange: (change: Partial<By>) => void }) {
  const now = choices(recipes, by), name = sectionName(by.section);
  return (
    <div className="space-y-2">
      <Chips label="Meat, dairy or pareve" value={by.kind ?? "all"} options={[{ value: "all", label: "All" }, ...(Object.keys(KINDS) as Kind[]).map(k => ({ value: k, label: KINDS[k] }))]} onChange={k => onChange({ kind: k === "all" ? null : k as Kind })} />
      {name ? <Chips key={by.section} label={`Kinds of ${name.toLowerCase()}`} value={now.by.group ?? ""} options={now.groups.map(g => ({ value: g.name, label: g.name }))} onChange={g => onChange({ group: g === now.by.group ? null : g })}
        before={<button type="button" aria-label={`${name}, show all sections`} onClick={() => onChange({ section: null, group: null })} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-brand bg-brand-soft pl-4 pr-3 text-sm font-semibold text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">{name}<X className="h-4 w-4 text-brand" aria-hidden="true" /></button>} />
        : now.sections.length > 1 && <Chips label="Sections" value="" options={now.sections.map(s => ({ value: s.id, label: s.name }))} onChange={section => onChange({ section, group: null })} />}
    </div>
  );
}
