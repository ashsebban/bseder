"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { cn } from "@/lib/cn";
import type { SeenBy } from "../lib/books";
import { COURSES, COURSE_WORDS, KINDS, linesOf, MAX_RECIPES, recipeSchema, type Course, type Kind, type RecipeData } from "../lib/recipe";
import { concern, fitKind, kindsFor, turnedInto } from "../lib/kashrus";
import { openSteps } from "../lib/steps";
import type { Pasted } from "../lib/paste";
import { DishArt } from "./dish-art";
import { foundText, PasteRecipe } from "./paste-recipe";
import { noteBox, PartTitle, titleText } from "./recipe-page";
import { finishEntry, startEntry, WriteIngredients, writtenIn, type Entry } from "./write-ingredients";
import { blankLine, Grow, PickWord } from "./write-on";
import { WriteSteps } from "./write-steps";

/** Shorter than recipeSchema allows, so a name fits on its card. Longer ones saved before still load. */
const NAME_LENGTH = 60;
const number = (text: string) => text.trim() ? Number(text) : null;

interface Fields { title: string; course: Course; kind: Kind; serves: string; minutes: string; entry: Entry; steps: string[]; note: string; /** Drafts from before this was asked don't have it. */ credit?: string; seenBy: SeenBy }
type Start = RecipeData & { seenBy: SeenBy };
const fieldsOf = (r?: Start): Fields => ({ seenBy: r?.seenBy ?? "shared", title: r?.title ?? "", course: r?.course ?? "Main", kind: r?.kind ?? "pareve", serves: r?.serves ? String(r.serves) : "", minutes: r?.minutes ? String(r.minutes) : "", entry: startEntry(r?.ingredients), steps: openSteps(r?.steps ?? []), note: r?.note ?? "", credit: r?.credit ?? "" });
// What was typed and not saved, kept in this tab: swiping back by mistake shouldn't lose a whole recipe.
function readDraft(key: string): Fields | null {
  try { return JSON.parse(window.sessionStorage.getItem(key) ?? "null") as Fields | null; } catch { return null; }
}
function keepDraft(key: string, fields: Fields | null) {
  try { if (fields) window.sessionStorage.setItem(key, JSON.stringify(fields)); else window.sessionStorage.removeItem(key); } catch { /* It just isn't kept. */ }
}

type Part = "title" | "facts" | "ingredients" | "steps" | "note";
const PROBLEMS: Record<string, [Part, string]> = {
  title: ["title", "Give it a name first."], serves: ["facts", "How many it feeds should be a number from 1 to 100."], minutes: ["facts", "Minutes should be a whole number, up to 2,880."],
  ingredients: ["ingredients", "Add at least one ingredient."], steps: ["steps", "Write at least one step."], note: ["note", "The note is too long."],
};

/**
 * Writing a recipe looks like reading one (recipe-view.tsx), and both are made of recipe-page.tsx. It is a page and not a
 * sheet: a phone keeps the line being typed on above its keyboard by itself on a page, and doesn't in a sheet.
 */
export function RecipeForm({ title: heading, start, draftKey, isFull, isSharing, sharedBooks, onSave, onClose }: { title: string; start?: Start; draftKey: string; /** There is no room for a new one. */ isFull: boolean; isSharing: boolean; /** Shared cookbooks it is in, which it leaves if it turns private. */ sharedBooks: string[]; onSave: (recipe: RecipeData, seenBy: SeenBy) => Promise<boolean>; onClose: () => void }) {
  const [draft] = useState(() => readDraft(draftKey));
  const [resumed, setResumed] = useState(!!draft);
  const [fields, setFields] = useState<Fields>(() => ({ ...fieldsOf(start), ...draft }));
  /** Said next to the part it is about, or at the top when it's about saving. */
  const [problem, setProblem] = useState<{ part: Part | "top"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  /** Why the kind changed by itself. */
  const [turned, setTurned] = useState("");
  /** What they were told about and are saving anyway. */
  const [told, setTold] = useState("");
  /** The words they pasted, while they are on that page. Null: they aren't. */
  const [pasting, setPasting] = useState<string | null>(null), [pasted, setPasted] = useState<{ found: Pasted; text: string } | null>(null);
  const page = useRef<HTMLElement>(null);
  const { title, course, kind, serves, minutes, entry, steps, note, credit = "", seenBy } = fields;
  useEffect(() => {
    if (!problem) return;
    if (problem.part === "top") window.scrollTo({ top: 0 });
    else page.current?.querySelector<HTMLElement>(`[data-part=${problem.part}] :is(input, textarea)`)?.focus();
  }, [problem]);
  useEffect(() => { if (told) page.current?.querySelector<HTMLElement>("[data-part=ingredients] input")?.focus(); }, [told]);
  function set(next: Partial<Fields>) {
    const now = { ...fields, ...next };
    now.kind = fitKind(now.course, now.kind);
    const before = writtenIn(fields.entry), after = writtenIn(now.entry), turn = next.kind ? null : turnedInto(now.course, now.kind, before, after);
    if (turn) now.kind = turn.kind;
    if (turn || now.kind !== fields.kind || before.join() !== after.join()) setTurned(turn?.why ?? "");
    setFields(now);
    setProblem(null);
    keepDraft(draftKey, now);
  }
  function startOver() { setPasted(null); setTurned(""); keepDraft(draftKey, null); setFields(fieldsOf(start)); setProblem(null); setResumed(false); }
  /** Fills in the page. What wasn't found stays the way it was, so it can be written by hand. */
  function fill(found: Pasted, text: string) {
    setPasted({ found, text });
    setPasting(null);
    setResumed(false);
    set({
      title: found.title.slice(0, NAME_LENGTH), entry: startEntry(found.ingredients), steps: openSteps(found.steps), note: found.note,
      serves: found.serves ? String(found.serves) : "", minutes: found.minutes ? String(found.minutes) : "", ...(found.course && { course: found.course }), ...(found.kind && { kind: found.kind }),
    });
    window.scrollTo(0, 0);
  }
  async function save() {
    const ingredients = finishEntry(entry);
    if (!ingredients) return setProblem({ part: "ingredients", text: `What is the ${entry.draft.amount.trim()} for?` });
    // The last ingredient can still be on the line, so look at the kind and what goes together once more.
    const finalKind = turnedInto(course, kind, writtenIn(entry), ingredients)?.kind ?? kind, wrong = concern(course, finalKind, ingredients, title);
    const made = recipeSchema.safeParse({ title, course, kind: finalKind, serves: number(serves), minutes: number(minutes), ingredients, steps: linesOf(steps.join("\n"), true), note, ...(credit.trim() && { credit }) });
    if (!made.success) {
      const { path, code } = made.error.issues[0]!, [part, text] = PROBLEMS[String(path[0])] ?? ["top", "Check what you wrote."];
      return setProblem({ part, text: code === "too_big" && part === "ingredients" ? "One of these is too long, or there are more than 60." : code === "too_big" && part === "steps" ? "One of these is too long, or there are more than 40." : text } as { part: Part; text: string });
    }
    if (wrong && told !== wrong) {
      setTold(wrong);
      set({ kind: finalKind, entry: startEntry(ingredients) });
      return;
    }
    setProblem(null);
    setBusy(true);
    if (await onSave(made.data, seenBy)) keepDraft(draftKey, null); else { setProblem({ part: "top", text: isFull ? `Your cookbook is full, with ${MAX_RECIPES} recipes. Delete one you don’t make anymore, then save this one.` : "That didn’t save. Try again." }); setBusy(false); }
  }
  if (pasting !== null) return <PasteRecipe start={pasting} onDone={fill} onClose={() => setPasting(null)} />;
  const isEmpty = !title && !note && !finishEntry(entry)?.length && !entry.draft.amount && !steps.some(Boolean);
  const worry = concern(course, kind, writtenIn(entry), title);
  const says = (part: Part | "top") => problem?.part === part && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{problem.text}</p>;
  const count = cn(blankLine, "w-11 text-center font-semibold tabular-nums");
  return (
    <section ref={page} aria-label={heading} className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={heading} back={{ label: "Back to the cookbook", onClick: onClose }}><Button size="sm" className="shrink-0" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save recipe"}</Button></PageHeader>
      {says("top")}
      {resumed && <div className="flex items-center justify-between gap-3 text-sm text-text-muted"><p>Here’s what you wrote before.</p><Button size="sm" variant="ghost" onClick={startOver}>Start over</Button></div>}
      {!start && isEmpty && !pasted && <Button variant="secondary" className="w-full gap-2" onClick={() => setPasting("")}><ClipboardPaste className="h-5 w-5" aria-hidden="true" />Paste from a photo or message</Button>}
      {pasted && <div role="status" className="space-y-2 rounded-2xl border border-line bg-surface p-4 text-base text-text">
        <p>Filled in {foundText(pasted.found)}. <strong>Check the amounts against the original</strong> before you save.</p>
        {pasted.found.check.length > 0 && <p className="font-semibold text-warning">This looks misread: {pasted.found.check.map(i => `“${i}”`).join(", ")}</p>}
        {pasted.found.left.length > 0 && <details><summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-brand">{pasted.found.left.length === 1 ? "1 line wasn’t used" : `${pasted.found.left.length} lines weren’t used`}</summary><ul className="space-y-1 text-sm text-text-muted">{pasted.found.left.slice(0, 30).map((line, i) => <li key={i} className="line-clamp-2 break-words">{line}</li>)}</ul></details>}
        <Button size="sm" variant="ghost" className="-ml-3" onClick={() => setPasting(pasted.text)}>Change what I pasted</Button>
      </div>}
      <Card className="overflow-hidden">
        {/* It changes as they write the name. */}
        <DishArt dish={{ title, course, ingredients: [] }} className="h-36 pb-2 pt-3" />
        <div className="space-y-8 p-4 pb-6 sm:p-6">
          <div>
            <div data-part="title"><Grow label="Name" className={titleText} maxLength={NAME_LENGTH} value={title} onChange={text => set({ title: text.replace(/[\r\n]+/g, " ") })} placeholder="What are you making?" />{title.length > NAME_LENGTH - 15 && <p role="status" className="mt-1 text-sm text-text-muted">{title.length < NAME_LENGTH ? `${NAME_LENGTH - title.length} letters left` : "That’s as long as a name can be."}</p>}{says("title")}</div>
            <div data-part="facts">
              <div className="mt-1 flex flex-wrap items-end gap-x-2 text-base leading-6 text-text">
                <PickWord label="Kind" value={kind} shown={KINDS[kind]} onPick={v => set({ kind: v as Kind })}>{kindsFor(course).map(k => <option key={k} value={k}>{KINDS[k]}</option>)}</PickWord>
                <PickWord label="Course" value={course} shown={COURSE_WORDS[course]} onPick={v => set({ course: v as Course })}>{COURSES.map(c => <option key={c}>{c}</option>)}</PickWord>
                <span className="inline-flex items-end"><span className="pb-1 pr-2">for</span><input data-line aria-label="Serves" className={count} inputMode="numeric" maxLength={3} value={serves} onChange={e => set({ serves: e.target.value })} /><span className="pb-1">,</span></span>
                <span className="inline-flex items-end gap-2"><span className="pb-1">ready in</span><input data-line aria-label="Minutes in all" className={count} inputMode="numeric" maxLength={4} value={minutes} onChange={e => set({ minutes: e.target.value })} /><span className="pb-1">minutes</span></span>
              </div>
              {says("facts")}
            </div>
          </div>
          <div data-part="ingredients"><PartTitle>Ingredients</PartTitle><WriteIngredients entry={entry} onChange={next => set({ entry: next })} remark={<p role="status" className={cn("text-sm", worry ? "mt-2 font-semibold text-warning" : turned && "mt-2 text-text-muted")}>{worry ? worry + (told === worry ? " If it’s right, tap Save recipe again." : "") : turned}</p>} />{says("ingredients")}</div>
          <div data-part="steps"><PartTitle>Steps</PartTitle><WriteSteps steps={steps} onChange={next => set({ steps: next })} />{says("steps")}</div>
          <div data-part="note"><Grow label="Note" className={noteBox} maxLength={1000} value={note} onChange={text => set({ note: text })} placeholder="A note for next time: what to change, whether it freezes." />{says("note")}
            <label className="mt-3 flex items-end gap-2 text-base leading-6 text-text"><span className="shrink-0 pb-1">From</span><input data-line aria-label="Whose recipe it is" className={cn(blankLine, "min-w-0 flex-1")} maxLength={60} value={credit} onChange={e => set({ credit: e.target.value })} placeholder="my mother, a friend…" /></label></div>
          {isSharing && <div>
            <div className="flex flex-wrap items-end gap-x-2 text-base leading-6 text-text"><span className="pb-1">Seen by</span><PickWord label="Who can see it" value={seenBy} shown={seenBy === "me" ? "only me" : "me and the people I share with"} onPick={v => set({ seenBy: v as SeenBy })}><option value="shared">Me and the people I share with</option><option value="me">Only me</option></PickWord></div>
            {seenBy === "me" && sharedBooks.length > 0 && <p role="status" className="mt-2 text-sm text-text-muted">It comes out of {sharedBooks.map(b => `“${b}”`).join(" and ")}, because other people can see {sharedBooks.length === 1 ? "that cookbook" : "those"}.</p>}
          </div>}
        </div>
      </Card>
    </section>
  );
}
