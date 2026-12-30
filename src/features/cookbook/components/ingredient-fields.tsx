"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { RemoveButton } from "@/components/ui/tick-list";
import { cn } from "@/lib/cn";
import { readIngredient, UNIT_IDS, UNITS, writeIngredient, type Ingredient, type UnitId } from "../lib/ingredient";
import { linesOf } from "../lib/recipe";

const NOTHING: Ingredient = { amount: "", unit: "", item: "" };
/** `at` is the one being changed; null adds a new one at the end. `list` is all of them as text, while they are typed or pasted that way. */
export interface Entry { lines: string[]; draft: Ingredient; at: number | null; list: string | null }
export const startEntry = (lines: string[] = []): Entry => ({ lines, draft: NOTHING, at: null, list: null });
/** Puts in what is still in the boxes, so nobody loses the last one by tapping Save. Null: there is an amount, but not of what. */
export function finishEntry({ lines, draft, at, list }: Entry): string[] | null {
  if (list !== null) return linesOf(list);
  if (!draft.item.trim()) return draft.amount.trim() && at === null ? null : lines;
  const text = writeIngredient(draft);
  return at === null ? [...lines, text] : lines.map((line, i) => i === at ? text : line);
}

const FRACTIONS = [["1/4", "¼"], ["1/3", "⅓"], ["1/2", "½"], ["2/3", "⅔"], ["3/4", "¾"]] as const;
const GROUPS = [...new Set(UNIT_IDS.map(id => UNITS[id].group))];
const box = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base font-normal text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
const label = "block space-y-1 text-sm font-semibold text-text";

/** Asks for one ingredient at a time: how much, the measurement, and what it is. */
export function IngredientFields({ entry, onChange }: { entry: Entry; onChange: (next: Entry) => void }) {
  const { lines, draft, at, list } = entry;
  const amount = useRef<HTMLInputElement>(null), item = useRef<HTMLInputElement>(null);
  const goTo = useRef(false);
  /** Next to the box it is about, where a phone's keyboard doesn't cover it. */
  const [problem, setProblem] = useState("");
  useEffect(() => { if (goTo.current) { goTo.current = false; amount.current?.focus(); } });
  const set = (next: Partial<Ingredient>) => { setProblem(""); onChange({ ...entry, draft: { ...draft, ...next } }); };
  /** Keeps what is in the boxes, then opens another one, or empty boxes for the next. */
  function put(then: number | null) {
    const next = finishEntry(entry);
    if (!next) { setProblem(`What is the ${draft.amount.trim()} for?`); item.current?.focus(); return; }
    setProblem("");
    goTo.current = true;
    onChange({ lines: next, at: then, list: null, draft: then === null ? NOTHING : readIngredient(next[then]!) });
  }
  function add() {
    if (draft.item.trim() || draft.amount.trim() || at !== null) put(null); else amount.current?.focus();
  }
  function fraction(part: string) {
    const [, whole = "", now = ""] = /^(\d+(?!\/|\d))?\s*(\d+\/\d+)?$/.exec(draft.amount.trim()) ?? [];
    set({ amount: [whole, now === part ? "" : part].filter(Boolean).join(" ") });
  }
  const enter = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); add(); } };

  if (list !== null) return (
    <div className="space-y-1">
      <label className={label}><span>Ingredients, one on each line</span><textarea className={cn(box, "py-2")} rows={8} value={list} onChange={e => onChange({ ...entry, list: e.target.value })} placeholder={"6 potatoes\n2 onions\n4 eggs"} /></label>
      <Button size="sm" variant="ghost" onClick={() => onChange(startEntry(linesOf(list)))}>Add them one at a time</Button>
    </div>
  );
  const boxes = (
    <div data-keep-together className="space-y-3 rounded-2xl border border-line bg-surfaceMuted p-3">
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
        <label className={label}><span>Amount</span><input ref={amount} className={box} inputMode="decimal" maxLength={12} autoComplete="off" value={draft.amount} onChange={e => set({ amount: e.target.value })} onKeyDown={enter} /></label>
        <label className={label}><span>Measurement</span>
          <Select aria-label="Measurement" className="font-normal" value={draft.unit} onChange={e => set({ unit: e.target.value as UnitId | "" })}>
            <option value="">None</option>
            {GROUPS.map(g => <optgroup key={g} label={g}>{UNIT_IDS.filter(id => UNITS[id].group === g).map(id => <option key={id} value={id}>{UNITS[id].label}</option>)}</optgroup>)}
          </Select></label>
      </div>
      <div role="group" aria-label="Fractions" className="grid grid-cols-5 gap-2">
        {FRACTIONS.map(([part, glyph]) => {
          const on = draft.amount.trim().split(/\s+/).at(-1) === part;
          return <button key={part} type="button" aria-label={part} aria-pressed={on} onClick={() => fraction(part)} className={cn("min-h-11 rounded-lg border text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", on ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-text")}>{glyph}</button>;
        })}
      </div>
      <div className="flex items-end gap-2">
        <label className={cn(label, "min-w-0 flex-1")}><span>Item</span><input ref={item} className={box} maxLength={90} autoComplete="off" autoCapitalize="none" enterKeyHint={at === null ? "next" : "done"} value={draft.item} onChange={e => set({ item: e.target.value })} onKeyDown={enter} placeholder={lines.length ? undefined : "carrots"} /></label>
        <Button variant="secondary" className="min-h-11" onClick={add}>{at === null ? "Add" : "Done"}</Button>
      </div>
      {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
    </div>
  );
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold text-text">Ingredients</legend>
      <ul className="mb-2 divide-y divide-line/60">
        {lines.map((line, i) => i === at ? <li key={i} className="py-2">{boxes}</li> : (
          <li key={i} className="flex items-start">
            <button type="button" aria-label={`Change ${line}`} onClick={() => put(i)} className="min-h-12 min-w-0 flex-1 break-words rounded-lg py-3 text-left text-base leading-6 text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{line}</button>
            <RemoveButton what={line} onClick={() => onChange({ ...entry, lines: lines.filter((_, n) => n !== i), at: at !== null && at > i ? at - 1 : at })} />
          </li>
        ))}
      </ul>
      {at === null && boxes}
      <Button size="sm" variant="ghost" className="mt-1" onClick={() => { const all = finishEntry(entry); if (all) { setProblem(""); onChange({ ...startEntry(), list: all.join("\n") }); } else put(null); }}>Type or paste a whole list</Button>
    </fieldset>
  );
}
