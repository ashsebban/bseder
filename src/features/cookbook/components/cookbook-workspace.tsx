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
import { loadKitchen, saveBook, saveRecipe, type Changed, type Kitchen, type RecipeAction } from "../lib/api";
import { fits, type BookAction } from "../lib/books";
import { COURSES, search, type Course, type Recipe } from "../lib/recipe";
import { AddToMeal } from "./add-to-meal";
import { BookPage } from "./book-page";
import { BookForm, ChooseDishes, PutInBooks } from "./book-sheets";
import { BookShelf, SAMPLE_BOOK, STARRED } from "./book-shelf";
import { DishGrid } from "./dish-card";
import { RecipeForm } from "./recipe-form";
import { RecipeView } from "./recipe-view";

type Writing = "new" | "edit" | "copy";
/** Where they are, all of it in the address, so Back and reloading work. */
interface Place { recipe: string | null; book: string | null; write: Writing | null; /** A meal they are picking something for. */ for: string | null }
const NOWHERE: Place = { recipe: null, book: null, write: null, for: null };
function placeNow(): Place {
  const params = new URLSearchParams(window.location.search), write = params.get("write");
  return { recipe: params.get("recipe"), book: params.get("book"), for: params.get("for"), write: write === "new" || write === "edit" || write === "copy" ? write : null };
}
type Sheet = { kind: "meal" | "books"; recipe: Recipe } | { kind: "new"; recipe?: Recipe } | { kind: "edit" | "choose" };

export function CookbookWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [failed, setFailed] = useState(false);
  const [place, setPlace] = useState(NOWHERE);
  const [words, setWords] = useState("");
  const [course, setCourse] = useState<Course | null>(null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const load = () => { setFailed(false); loadKitchen().then(setKitchen, () => setFailed(true)); };
  useEffect(() => {
    const read = () => { setPlace(placeNow()); setSheet(null); };
    read();
    load();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  // Worked out after the page loads, so the server's clock never decides which Shabbos it is.
  const plan = useMemo(() => kitchen && nextPlan(new Date(), preferences), [kitchen, preferences]);
  /** Leaving the form takes its place in the history, so Back never opens it again. */
  function go(to: Partial<Place>) {
    const next = { ...place, write: null, ...to };
    const params = new URLSearchParams(Object.entries(next).flatMap(([k, v]) => v ? [[k, v]] : [])).toString();
    window.history[place.write ? "replaceState" : "pushState"](null, "", params ? "?" + params : window.location.pathname);
    setPlace(next);
    setSheet(null);
    window.scrollTo(0, 0);
  }
  async function change(saving: Promise<Changed>, then?: (changed: Changed) => void) {
    try {
      const changed = await saving;
      setKitchen(changed);
      then?.(changed);
      return true;
    } catch { return false; }
  }
  const save = (body: RecipeAction) => change(saveRecipe(body), ({ id }) => {
    go({ recipe: body.action === "remove" ? null : id });
    // Written from inside a cookbook, so that's where it goes. A private one stays out of a shared cookbook.
    if (body.action === "add" && book?.from === "you" && fits({ seenBy: body.seenBy }, book)) void change(saveBook({ action: "dishes", id: book.id, add: [id], remove: [] }));
  });
  /** The star answers at once. If it didn't save, the page goes back to what the server has. */
  function star(r: Recipe) {
    const on = !r.starred;
    setKitchen(now => now && { ...now, recipes: now.recipes.map(x => x.id === r.id ? { ...x, starred: on, stars: Math.max(0, x.stars + (on ? 1 : -1)) } : x) });
    void change(saveRecipe({ action: "star", id: r.id, on })).then(ok => { if (!ok) load(); });
  }
  const all = kitchen?.recipes, books = kitchen?.cookbooks ?? [], isSharing = !!kitchen?.isSharing;
  const mine = books.filter(b => b.from === "you"), book = books.find(b => b.id === place.book), open = all?.find(r => r.id === place.recipe);
  const editBook = (body: BookAction) => change(saveBook(body), ({ id }) => { if (body.action === "add") go({ book: id, recipe: null }); else if (body.action === "remove") go({ book: null }); else setSheet(s => s?.kind === "edit" ? null : s); });
  const close = () => setSheet(null);
  const sheets = kitchen && sheet && <>
    {sheet.kind === "meal" && plan && <AddToMeal recipe={sheet.recipe} all={kitchen.recipes} date={plan.date} meals={plan.meals} start={place.for} onClose={close} />}
    {sheet.kind === "books" && open && <PutInBooks recipe={open} books={mine} onSave={editBook} onNew={() => setSheet({ kind: "new", recipe: open })} onClose={close} />}
    {sheet.kind === "new" && <BookForm used={mine.map(b => b.cover)} dish={sheet.recipe} recipes={kitchen.recipes} isSharing={isSharing} onSave={editBook} onClose={close} />}
    {sheet.kind === "edit" && book && <BookForm used={[]} book={book} recipes={kitchen.recipes} isSharing={isSharing} onSave={editBook} onClose={close} />}
    {sheet.kind === "choose" && book && <ChooseDishes book={book} recipes={kitchen.recipes} onSave={editBook} onClose={close} />}
  </>;

  const { write } = place;
  if (write === "new" || (open && (write === "copy" || (write === "edit" && open.from === "you")))) return (
    <RecipeForm key={write + open?.id} title={write === "new" ? "New recipe" : write === "edit" ? "Edit recipe" : "Your version"} start={open} draftKey={["beseder.recipe-draft.v2", storageScope, write, open?.id].join(":")} onClose={() => go({})}
      isSharing={isSharing} sharedBooks={write === "edit" ? mine.filter(b => b.seenBy === "shared" && b.recipeIds.includes(open!.id)).map(b => b.name) : []}
      onSave={(recipe, seenBy) => save(write === "edit" && open ? { action: "change", id: open.id, recipe, seenBy } : { action: "add", recipe, seenBy })} />
  );
  if (open) return <><RecipeView key={open.id} recipe={open} isSharing={isSharing} inBooks={mine.filter(b => b.recipeIds.includes(open.id)).map(b => b.name)} onBack={() => go({ recipe: null })} onAdd={() => setSheet({ kind: "meal", recipe: open })} onStar={() => star(open)} onBooks={() => setSheet(mine.length ? { kind: "books", recipe: open } : { kind: "new", recipe: open })} onEdit={() => go({ write: "edit" })} onCopy={() => go({ write: "copy" })} onRemove={() => save({ action: "remove", id: open.id })} />{sheets}</>;
  const opened = !all ? null : book ? { book, name: book.name, cover: book.cover, lettering: book.lettering, empty: book.from === "you" ? "A brand new cookbook. What goes in first?" : "Nothing in it yet.", recipes: book.recipeIds.flatMap(id => all.filter(r => r.id === id)) }
    : place.book === STARRED ? { name: "Starred", cover: "stars" as const, lettering: "classic" as const, empty: "Tap the star on any dish to keep it here.", recipes: all.filter(r => r.starred) }
    : place.book === SAMPLE_BOOK ? { name: "Samples", cover: "stripes" as const, lettering: "classic" as const, empty: "", recipes: all.filter(r => r.from === "sample") } : null;
  if (opened) return (
    <><BookPage {...opened} onWrite={() => go({ write: "new" })} isSharing={isSharing} onBack={() => go({ book: null })} onEdit={() => setSheet({ kind: "edit" })} onChoose={() => setSheet({ kind: "choose" })} onOpen={id => go({ recipe: id })} onStar={star} />{sheets}</>
  );
  // The made-up samples have a book of their own once there are real dishes. Searching still finds them.
  const hasReal = !!all?.some(r => r.from !== "sample"), dishes = all?.filter(r => !hasReal || r.from !== "sample") ?? [];
  const found = search(words.trim() ? all ?? [] : dishes, words, course);
  const meal = plan?.meals.find(m => m.id === place.for);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Cookbook"><Button size="sm" className="gap-1" onClick={() => go({ recipe: null, write: "new" })}><Plus className="h-4 w-4" aria-hidden="true" />New recipe</Button></PageHeader>
      {failed ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>The recipes didn’t load.</p><Button size="sm" variant="secondary" onClick={load}>Try again</Button></Card>
        : !all ? <p role="status" className="py-6 text-sm text-text-muted">Loading the recipes…</p> : <>
        {(place.recipe || place.book) && <p role="status" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-text">That {place.recipe ? "recipe" : "cookbook"} isn’t here anymore.</p>}
        {meal && <p className="text-base font-semibold text-text">Pick something for {meal.label}</p>}
        <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand">
          <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
          <input type="search" aria-label="Search recipes" placeholder="Search a dish or an ingredient" value={words} onChange={e => setWords(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
        </label>
        {/* While searching, the answers come first. */}
        {!words.trim() && <BookShelf books={books} starred={all.filter(r => r.starred).length} samples={hasReal ? all.length - dishes.length : 0} isSharing={isSharing} onOpen={id => go({ book: id, recipe: null })} onNew={() => setSheet({ kind: "new" })} />}
        <div className="flex items-center justify-between gap-3 pt-2">
          <h2 className="text-base font-bold text-text">Dishes</h2>
          <Select aria-label="Dish category" value={course ?? ""} onChange={e => setCourse((e.target.value || null) as Course | null)}>
            <option value="">All categories ({dishes.length})</option>
            {COURSES.map(c => <option key={c} value={c}>{c} ({dishes.filter(r => r.course === c).length})</option>)}
          </Select>
        </div>
        <DishGrid recipes={found} isSharing={isSharing} onOpen={id => go({ recipe: id })} onStar={star} />
        {!found.length && <p className="py-6 text-center text-base text-text-muted">{words ? "Nothing matches. Try another word." : "No recipes in this category yet."}</p>}
      </>}
      {sheets}
    </div>
  );
}
