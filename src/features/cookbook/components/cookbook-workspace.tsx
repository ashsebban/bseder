"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { Select } from "@/components/ui/select";
import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { nextPlan } from "@/features/shabbos/lib/coming";
import { loadRecipes, saveRecipe } from "../lib/api";
import { COURSES, KINDS, search, timeText, type Course, type Recipe } from "../lib/recipe";
import { AddToMeal } from "./add-to-meal";
import { CourseArt } from "./course-art";
import { RecipeForm } from "./recipe-form";
import { RecipeView } from "./recipe-view";

type Writing = "new" | "edit" | "copy";
const asked = (name: string) => new URLSearchParams(window.location.search).get(name);

export function CookbookWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  const [all, setAll] = useState<Recipe[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [forMeal, setForMeal] = useState<string | null>(null);
  const [words, setWords] = useState("");
  const [course, setCourse] = useState<Course | null>(null);
  const [writing, setWriting] = useState<Writing | null>(null);
  const [adding, setAdding] = useState<Recipe | null>(null);
  const load = () => { setFailed(false); loadRecipes().then(setAll, () => setFailed(true)); };
  useEffect(() => {
    const read = () => { const write = asked("write"); setOpenId(asked("recipe")); setForMeal(asked("for")); setWriting(write === "new" || write === "edit" || write === "copy" ? write : null); };
    read();
    load();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  // Worked out after the page loads, so the server's clock never decides which Shabbos it is.
  const plan = useMemo(() => all && nextPlan(new Date(), preferences), [all, preferences]);
  /** Leaving the form takes its place in the history, so Back never opens it again. */
  function show(id: string | null, write: Writing | null = null) {
    const params = new URLSearchParams({ ...(id ? { recipe: id } : {}), ...(write ? { write } : {}), ...(forMeal ? { for: forMeal } : {}) }).toString();
    window.history[writing ? "replaceState" : "pushState"](null, "", params ? "?" + params : window.location.pathname);
    setOpenId(id);
    setWriting(write);
    window.scrollTo(0, 0);
  }
  async function save(body: Parameters<typeof saveRecipe>[0]) {
    try {
      const { recipes, id } = await saveRecipe(body);
      setAll(recipes);
      show(body.action === "remove" ? null : id);
      return true;
    } catch { return false; }
  }
  const sheets = <>
    {adding && plan && <AddToMeal recipe={adding} all={all!} date={plan.date} meals={plan.meals} start={forMeal} onClose={() => setAdding(null)} />}
  </>;

  const open = all?.find(r => r.id === openId);
  if (writing === "new" || (open && (writing === "copy" || (writing === "edit" && open.from === "you")))) return (
    <RecipeForm key={writing + open?.id} title={writing === "new" ? "New recipe" : writing === "edit" ? "Edit recipe" : "Your version"} start={open} draftKey={["beseder.recipe-draft.v2", storageScope, writing, open?.id].join(":")} onClose={() => show(open?.id ?? null)}
      onSave={recipe => save(writing === "edit" && open ? { action: "change", id: open.id, recipe } : { action: "add", recipe })} />
  );
  if (open) return <><RecipeView key={open.id} recipe={open} onBack={() => show(null)} onAdd={() => setAdding(open)} onEdit={() => show(open.id, "edit")} onCopy={() => show(open.id, "copy")} onRemove={() => save({ action: "remove", id: open.id })} />{sheets}</>;
  const found = all ? search(all, words, course) : [];
  const meal = plan?.meals.find(m => m.id === forMeal);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title="Cookbook"><Button size="sm" className="gap-1" onClick={() => show(null, "new")}><Plus className="h-4 w-4" aria-hidden="true" />New</Button></PageHeader>
      {failed ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>The recipes didn’t load.</p><Button size="sm" variant="secondary" onClick={load}>Try again</Button></Card>
        : !all ? <p role="status" className="py-6 text-sm text-text-muted">Loading the recipes…</p> : <>
        {openId && <p role="status" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-text">That recipe isn’t here anymore.</p>}
        {meal && <p className="text-base font-semibold text-text">Pick something for {meal.label}</p>}
        <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand">
          <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          <input type="search" aria-label="Search recipes" placeholder="Search a dish or an ingredient" value={words} onChange={e => setWords(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
        </label>
        <div className="flex items-center justify-between gap-3">
          <Select aria-label="Dish category" value={course ?? ""} onChange={e => setCourse((e.target.value || null) as Course | null)}>
            <option value="">All categories</option>
            {COURSES.map(c => <option key={c} value={c}>{c} ({all.filter(r => r.course === c).length})</option>)}
          </Select>
          <span className="shrink-0 text-sm text-text-muted" role="status">{found.length} {found.length === 1 ? "recipe" : "recipes"}</span>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {found.map(r => (
            <li key={r.id}><Card className="h-full overflow-hidden">
              <button type="button" onClick={() => show(r.id)} className="flex h-full w-full flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
                <CourseArt course={r.course} className="h-24 w-full" />
                <span className="block p-3"><span className="block break-words font-serif text-lg font-semibold leading-snug text-text">{r.title}</span>
                  <span className="mt-1 block text-sm text-text-muted">{[KINDS[r.kind], r.minutes && timeText(r.minutes)].filter(Boolean).join(" · ")}</span>
                  {r.from !== "you" && <span className="block break-words text-sm text-text-muted">{r.from === "sample" ? "Sample" : `From ${r.from}`}</span>}</span>
              </button>
            </Card></li>
          ))}
        </ul>
        {!found.length && <p className="py-6 text-center text-base text-text-muted">{words ? "Nothing matches. Try another word." : "No recipes in this category yet."}</p>}
      </>}
      {sheets}
    </div>
  );
}
