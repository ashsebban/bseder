"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { COURSES, KINDS, linesOf, recipeSchema, type Course, type Kind, type RecipeData } from "../lib/recipe";
import { finishEntry, IngredientFields, startEntry } from "./ingredient-fields";

const box = "w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
const label = "block space-y-1 text-sm font-semibold text-text";
const number = (text: string) => text.trim() ? Number(text) : null;

export function RecipeForm({ title: heading, start, onSave, onClose }: { title: string; start?: RecipeData; onSave: (recipe: RecipeData) => Promise<boolean>; onClose: () => void }) {
  const [title, setTitle] = useState(start?.title ?? "");
  const [course, setCourse] = useState<Course>(start?.course ?? "Main");
  const [kind, setKind] = useState<Kind>(start?.kind ?? "pareve");
  const [serves, setServes] = useState(start?.serves ? String(start.serves) : "");
  const [minutes, setMinutes] = useState(start?.minutes ? String(start.minutes) : "");
  const [entry, setEntry] = useState(() => startEntry(start?.ingredients));
  const [steps, setSteps] = useState(start?.steps.join("\n") ?? "");
  const [note, setNote] = useState(start?.note ?? "");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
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
    if (await onSave(made.data)) onClose(); else { setProblem("That didn’t save. Try again."); setBusy(false); }
  }
  return (
    <ResponsiveDialog open onClose={onClose} title={heading} footer={<>
      {problem && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save recipe"}</Button>
    </>}>
      <div className="space-y-4">
        <label className={label}><span>Name</span><input className={`${box} min-h-11`} maxLength={80} value={title} onChange={e => setTitle(e.target.value)} placeholder="Bubby’s potato kugel" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}><span>Course</span><Select aria-label="Course" value={course} onChange={e => setCourse(e.target.value as Course)}>{COURSES.map(c => <option key={c}>{c}</option>)}</Select></label>
          <label className={label}><span>Kind</span><Select aria-label="Kind" value={kind} onChange={e => setKind(e.target.value as Kind)}>{Object.entries(KINDS).map(([k, name]) => <option key={k} value={k}>{name}</option>)}</Select></label>
          <label className={label}><span>Serves</span><input className={`${box} min-h-11`} inputMode="numeric" value={serves} onChange={e => setServes(e.target.value)} /></label>
          <label className={label}><span>Minutes in all</span><input className={`${box} min-h-11`} inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
        </div>
        <IngredientFields entry={entry} onChange={setEntry} onProblem={setProblem} />
        <label className={label}><span>Steps, one on each line</span><textarea className={`${box} py-2 font-normal`} rows={7} value={steps} onChange={e => setSteps(e.target.value)} placeholder={"Heat the oven to 375°F.\nGrate the potatoes and onions."} /></label>
        <label className={label}><span>Note</span><textarea className={`${box} py-2 font-normal`} rows={2} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} placeholder="Freezes well" /></label>
      </div>
    </ResponsiveDialog>
  );
}
