"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { readIngredient, UNIT_IDS, UNITS, unitName, writeIngredient, type Ingredient, type UnitId } from "../lib/ingredient";
import { linesOf } from "../lib/recipe";
import { IngredientText, ingredientRow } from "./recipe-page";
import { blankLine, Grow, PickWord } from "./write-on";

const NOTHING: Ingredient = { amount: "", unit: "", item: "" };
/** `at` is the one being changed; null writes a new one at the end. `list` is all of them as text, while they are typed or pasted that way. */
export interface Entry { lines: string[]; draft: Ingredient; at: number | null; list: string | null }
export const startEntry = (lines: string[] = []): Entry => ({ lines, draft: NOTHING, at: null, list: null });
/** The ones already on the page. */
export const writtenIn = ({ lines, list }: Entry) => list === null ? lines : linesOf(list);
/** Puts in what is still being written, so nobody loses the last one by tapping Save. Null: there is an amount, but not of what. */
export function finishEntry({ lines, draft, at, list }: Entry): string[] | null {
  if (list !== null) return linesOf(list);
  if (!draft.item.trim()) return draft.amount.trim() && at === null ? null : lines;
  const text = writeIngredient(draft);
  return at === null ? [...lines, text] : lines.map((line, i) => i === at ? text : line);
}

const FRACTIONS = [["1/4", "¼"], ["1/3", "⅓"], ["1/2", "½"], ["2/3", "⅔"], ["3/4", "¾"]] as const;
const GROUPS = [...new Set(UNIT_IDS.map(id => UNITS[id].group))];
/** Tapping one of these keeps the place in the line, and the keyboard open. It also keeps the tools there, so nothing moves out from under a click. */
const stay = (e: MouseEvent) => e.preventDefault();

/** Each ingredient is written where it will be printed: how much, the measurement, and what it is. */
export function WriteIngredients({ entry, onChange, remark }: { entry: Entry; onChange: (next: Entry) => void; /** About all of them, right under the line being written, where a phone's keyboard doesn't cover it. */ remark?: ReactNode }) {
  const { lines, draft, at, list } = entry;
  const amount = useRef<HTMLInputElement>(null), item = useRef<HTMLInputElement>(null);
  const goTo = useRef(false);
  const [isWriting, setWriting] = useState(false);
  const [problem, setProblem] = useState("");
  useEffect(() => { if (goTo.current) { goTo.current = false; amount.current?.focus(); } });
  const set = (next: Partial<Ingredient>) => { setProblem(""); onChange({ ...entry, draft: { ...draft, ...next } }); };
  /** Keeps what is being written, then opens another one, or an empty line for the next. */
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
    <div className="mt-2">
      <Grow isLined label="All the ingredients, one on each line" className="min-h-40 text-base leading-8" maxLength={8000} value={list} onChange={text => onChange({ ...entry, list: text })} placeholder={"6 potatoes\n2 onions\n4 eggs"} />
      {remark}
      <Button size="sm" variant="secondary" className="mt-3" onClick={() => onChange(startEntry(linesOf(list)))}>Done with the list</Button>
    </div>
  );
  const hasTools = isWriting || at !== null || !!(draft.amount || draft.unit || draft.item);
  const writing = (
    <div onFocus={() => setWriting(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setWriting(false); }}>
      <div className={cn(ingredientRow, "items-end")}>
        <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-end gap-x-2">
          <input data-line ref={amount} aria-label="Amount" className={cn(blankLine, "w-full font-semibold tabular-nums")} inputMode="decimal" maxLength={12} autoComplete="off" value={draft.amount} onChange={e => set({ amount: e.target.value })} onKeyDown={enter} placeholder={lines.length ? undefined : "6"} />
          <PickWord label="Measurement" value={draft.unit} shown={draft.unit ? unitName(draft) : "unit"} isEmpty={!draft.unit} className="h-11 w-full justify-between" onPick={value => { set({ unit: value as UnitId | "" }); }}>
            <option value="">No measurement</option>
            {GROUPS.map(g => <optgroup key={g} label={g}>{UNIT_IDS.filter(id => UNITS[id].group === g).map(id => <option key={id} value={id}>{UNITS[id].label}</option>)}</optgroup>)}
          </PickWord>
        </div>
        <input data-line ref={item} aria-label="Ingredient" className={cn(blankLine, "w-full")} maxLength={90} autoComplete="off" autoCapitalize="none" enterKeyHint={at === null ? "next" : "done"} value={draft.item} onChange={e => set({ item: e.target.value })} onKeyDown={enter} placeholder={lines.length ? "next ingredient" : "carrots"} />
      </div>
      {hasTools && (
        <div className="flex flex-wrap items-center gap-1 pt-2">
          <div role="group" aria-label="Fractions" className="flex min-w-[11.5rem] flex-1 gap-1">
            {FRACTIONS.map(([part, glyph]) => {
              const on = draft.amount.trim().split(/\s+/).at(-1) === part;
              return <button key={part} type="button" aria-label={part} aria-pressed={on} onMouseDown={stay} onClick={() => fraction(part)} className={cn("min-h-11 flex-1 rounded-lg text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", on ? "bg-brand-soft font-semibold text-brand" : "text-text-muted")}>{glyph}</button>;
            })}
          </div>
          {at !== null && <Button size="sm" variant="ghost" aria-label={`Remove ${lines[at]}`} onMouseDown={stay} onClick={() => { setProblem(""); onChange(startEntry(lines.filter((_, i) => i !== at))); }}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}
          <Button size="sm" variant="secondary" className="ml-auto" onMouseDown={stay} onClick={add}>{at === null ? "Add" : "Done"}</Button>
        </div>
      )}
      {problem && <p role="alert" className="pt-2 text-sm font-semibold text-destructive">{problem}</p>}
    </div>
  );
  return (
    <div className="mt-1">
      <ul className="divide-y divide-line/60">
        {lines.map((line, i) => <li key={i}>{i === at ? <div className="pb-3">{writing}</div> : (
          <button type="button" aria-label={`Change ${line}`} onClick={() => put(i)} className={cn(ingredientRow, "min-h-11 w-full rounded-lg py-2.5 text-left text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand")}><IngredientText text={line} /></button>
        )}</li>)}
      </ul>
      {at === null && writing}
      {remark}
      <button type="button" className="mt-2 min-h-11 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onMouseDown={stay} onClick={() => { const all = finishEntry(entry); if (all) { setProblem(""); onChange({ ...startEntry(), list: all.join("\n") }); } else put(null); }}>Paste a whole list</button>
    </div>
  );
}
