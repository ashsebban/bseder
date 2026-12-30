"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { Select } from "@/components/ui/select";
import { COURSES, KINDS, linesOf, recipeSchema, type Course, type Kind, type RecipeData } from "../lib/recipe";
import { finishEntry, IngredientFields, startEntry, type Entry } from "./ingredient-fields";

const box = "w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
const label = "block space-y-1 text-sm font-semibold text-text";
const number = (text: string) => text.trim() ? Number(text) : null;

interface Fields { title: string; course: Course; kind: Kind; serves: string; minutes: string; entry: Entry; steps: string; note: string }
const fieldsOf = (r?: RecipeData): Fields => ({ title: r?.title ?? "", course: r?.course ?? "Main", kind: r?.kind ?? "pareve", serves: r?.serves ? String(r.serves) : "", minutes: r?.minutes ? String(r.minutes) : "", entry: startEntry(r?.ingredients), steps: r?.steps.join("\n") ?? "", note: r?.note ?? "" });
// What was typed and not saved, kept in this tab: swiping back by mistake shouldn't lose a whole recipe.
function readDraft(key: string): Fields | null {
  try { return JSON.parse(window.sessionStorage.getItem(key) ?? "null") as Fields | null; } catch { return null; }
}
function keepDraft(key: string, fields: Fields | null) {
  try { if (fields) window.sessionStorage.setItem(key, JSON.stringify(fields)); else window.sessionStorage.removeItem(key); } catch { /* It just isn't kept. */ }
}

/**
 * A page and not a sheet, because it is long. A phone keeps the box being typed in above its keyboard by itself on a page,
 * and doesn't in a sheet.
 */
export function RecipeForm({ title: heading, start, draftKey, onSave, onClose }: { title: string; start?: RecipeData; draftKey: string; onSave: (recipe: RecipeData) => Promise<boolean>; onClose: () => void }) {
  const [draft] = useState(() => readDraft(draftKey));
  const [resumed, setResumed] = useState(!!draft);
  const [fields, setFields] = useState(() => draft ?? fieldsOf(start));
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const { title, course, kind, serves, minutes, entry, steps, note } = fields;
  function set(next: Partial<Fields>) {
    const now = { ...fields, ...next };
    setFields(now);
    keepDraft(draftKey, now);
  }
  function startOver() { keepDraft(draftKey, null); setFields(fieldsOf(start)); setProblem(""); setResumed(false); }
  async function save() {
    const ingredients = finishEntry(entry);
    if (!ingredients) return setProblem(`What is the ${entry.draft.amount.trim()} for? Add the ingredient, or clear the amount.`);
    const made = recipeSchema.safeParse({ title, course, kind, serves: number(serves), minutes: number(minutes), ingredients, steps: linesOf(steps, true), note });
    if (!made.success) {
      const field = String(made.error.issues[0]?.path[0]);
      return setProblem(({ title: "Give it a name, up to 80 letters.", serves: "Serves should be a number from 1 to 100.", minutes: "Minutes should be a whole number.",
        ingredients: "Add between 1 and 60 ingredients, up to 120 letters each.", steps: "Add the steps, one on each line.", note: "The note is too long." } as Record<string, string>)[field] ?? "Check what you typed.");
    }
    setProblem("");
    setBusy(true);
    if (await onSave(made.data)) keepDraft(draftKey, null); else { setProblem("That didn’t save. Try again."); setBusy(false); }
  }
  return (
    <section aria-label={heading} className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={heading} back={{ label: "Back to the cookbook", onClick: onClose }} />
      {resumed && <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-2 text-sm text-text"><p>Here’s what you typed before.</p><Button size="sm" variant="ghost" onClick={startOver}>Start over</Button></div>}
      <Card className="space-y-4 p-4">
        <label className={label}><span>Name</span><input className={`${box} min-h-11`} maxLength={80} value={title} onChange={e => set({ title: e.target.value })} placeholder="Bubby’s potato kugel" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}><span>Course</span><Select aria-label="Course" value={course} onChange={e => set({ course: e.target.value as Course })}>{COURSES.map(c => <option key={c}>{c}</option>)}</Select></label>
          <label className={label}><span>Kind</span><Select aria-label="Kind" value={kind} onChange={e => set({ kind: e.target.value as Kind })}>{Object.entries(KINDS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</Select></label>
          <label className={label}><span>Serves</span><input className={`${box} min-h-11`} inputMode="numeric" value={serves} onChange={e => set({ serves: e.target.value })} /></label>
          <label className={label}><span>Minutes in all</span><input className={`${box} min-h-11`} inputMode="numeric" value={minutes} onChange={e => set({ minutes: e.target.value })} /></label>
        </div>
        <IngredientFields entry={entry} onChange={next => set({ entry: next })} />
        <label className={label}><span>Steps, one on each line</span><textarea className={`${box} py-2 font-normal`} rows={7} value={steps} onChange={e => set({ steps: e.target.value })} placeholder={"Heat the oven to 375°F.\nGrate the potatoes and onions."} /></label>
        <label className={label}><span>Note</span><textarea className={`${box} py-2 font-normal`} rows={2} maxLength={1000} value={note} onChange={e => set({ note: e.target.value })} placeholder="Freezes well" /></label>
        {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
        <Button className="w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save recipe"}</Button>
      </Card>
    </section>
  );
}
