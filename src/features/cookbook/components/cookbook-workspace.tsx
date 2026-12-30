"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { SegmentedTabs } from "@/components/ui/tabs";
import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { nextPlan } from "@/features/shabbos/lib/coming";
import { loadKitchen, saveBook, saveRecipe, saveStar, type Changed, type Kitchen, type RecipeAction } from "../lib/api";
import { fits, inKitchen, type BookAction } from "../lib/books";
import { EVERYTHING, type By } from "../lib/find";
import { KINDS, MAX_RECIPES, scaled, type Kind, type Recipe, type Sort } from "../lib/recipe";
import { sectionName } from "../lib/sections";
import { AddToMeal } from "./add-to-meal";
import { BookPage } from "./book-page";
import { BookForm, ChooseDishes, PutInBooks } from "./book-sheets";
import { AllBooks, BookShelf, STARRED } from "./book-shelf";
import { CookingView } from "./cooking-view";
import type { RowSpots } from "./dish-row";
import { Finder } from "./finder";
import { KitchenHome } from "./kitchen-home";
import { RecipeForm } from "./recipe-form";
import { RecipeView } from "./recipe-view";

type Writing = "new" | "edit" | "copy";
/** Where they are, all of it in the address, so Back and reloading work. */
interface Place { /** Not their own kitchen, but what there is from others. */ tab: "browse" | null; recipe: string | null; book: string | null; /** Looking at every cookbook. */ all: string | null; /** The search page. */ find: string | null; /** Narrowing down: "meat", then "mains", then "Chicken". */ kind: Kind | null; section: string | null; group: string | null; /** Cooking the recipe. */ cook: string | null; write: Writing | null; /** A meal they are picking something for. */ for: string | null }
const NOWHERE: Place = { tab: null, recipe: null, book: null, all: null, find: null, kind: null, section: null, group: null, cook: null, write: null, for: null };
function placeNow(): Place {
  const params = new URLSearchParams(window.location.search), write = params.get("write"), kind = params.get("kind") ?? "";
  return { tab: params.get("tab") === "browse" ? "browse" : null, kind: Object.hasOwn(KINDS, kind) ? kind as Kind : null, recipe: params.get("recipe"), book: params.get("book"), all: params.get("all"), find: params.get("find"), section: params.get("section"), group: params.get("group"), cook: params.get("cook"), for: params.get("for"), write: write === "new" || write === "edit" || write === "copy" ? write : null };
}
const spotOf = (p: Place) => [p.tab, p.recipe, p.book, p.all, p.find, p.kind, p.section, p.group, p.cook].join("/");
type Sheet = { kind: "meal" | "books"; recipe: Recipe } | { kind: "new"; recipe?: Recipe } | { kind: "edit" | "choose" };

export function CookbookWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  const [kitchen, setKitchen] = useState<Kitchen | null>(null);
  const [failed, setFailed] = useState(false);
  const [place, setPlace] = useState(NOWHERE);
  const [words, setWords] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const rowSpots = useRef<Record<"kitchen" | "browse", RowSpots>>({ kitchen: new Map(), browse: new Map() });
  /** For the cookbook they are in, which starts with everything showing. */
  const [bookBy, setBookBy] = useState(EVERYTHING);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  /** Which recipes they are making more or less of, until they leave the page. */
  const [sizes, setSizes] = useState<Readonly<Record<string, number>>>({});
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
  /** How far down each page was when they left it, so the arrow back goes to the dish they were looking at. The browser's own Back does this by itself. */
  const spots = useRef(new Map<string, number>()), landing = useRef<number | null>(null);
  useLayoutEffect(() => { if (landing.current !== null) window.scrollTo(0, landing.current); landing.current = null; }, [place]);
  /** Leaving the form takes its place in the history, so Back never opens it again. */
  function go(to: Partial<Place>, isBack = false) {
    const next = { ...place, write: null, cook: null, ...to };
    spots.current.set(spotOf(place), window.scrollY);
    landing.current = isBack ? spots.current.get(spotOf(next)) ?? 0 : 0;
    if (next.book !== place.book) setBookBy(EVERYTHING);
    const params = new URLSearchParams(Object.entries(next).flatMap(([k, v]) => v ? [[k, v]] : [])).toString();
    window.history[place.write ? "replaceState" : "pushState"](null, "", params ? "?" + params : window.location.pathname);
    setPlace(next);
    setSheet(null);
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
    go({ recipe: body.action === "remove" ? null : id }, body.action === "remove");
    // Written from inside a cookbook, so that's where it goes. A private one stays out of a shared cookbook.
    if (body.action === "add" && book?.from === "you" && fits({ seenBy: body.seenBy }, book)) void change(saveBook({ action: "dishes", id: book.id, add: [id], remove: [] }));
  });
  /** The star shows at once. If it didn't save, the page goes back to what the server has. */
  function star(r: Recipe) {
    const on = !r.starred;
    setKitchen(now => now && { ...now, recipes: now.recipes.map(x => x.id === r.id ? { ...x, starred: on, stars: Math.max(0, x.stars + (on ? 1 : -1)) } : x) });
    saveStar(r.id, on).catch(load);
  }
  const all = kitchen?.recipes, books = kitchen?.cookbooks ?? [], isSharing = !!kitchen?.isSharing;
  const mine = books.filter(b => b.from === "you"), book = books.find(b => b.id === place.book), open = all?.find(r => r.id === place.recipe);
  const editBook = (body: BookAction) => change(saveBook(body), ({ id }) => { if (body.action === "add") go({ book: id, recipe: null }); else if (body.action === "remove") go({ book: null }, true); else setSheet(s => s?.kind === "edit" ? null : s); });
  const close = () => setSheet(null), timesOf = (r: Recipe) => sizes[r.id] ?? 1;
  const setTimes = (r: Recipe) => (times: number) => setSizes(now => ({ ...now, [r.id]: times }));
  // Kept the same between renders, because the sheet loads their plan again for a new one.
  const big = sheet?.kind === "meal" ? sheet.recipe : null, bigTimes = big ? timesOf(big) : 1, made = useMemo(() => big && scaled(big, bigTimes), [big, bigTimes]);
  const sheets = kitchen && sheet && <>
    {made && plan && <AddToMeal recipe={made} all={kitchen.recipes} date={plan.date} meals={plan.meals} start={place.for} onClose={close} />}
    {sheet.kind === "books" && open && <PutInBooks recipe={open} books={mine} onSave={editBook} onNew={() => setSheet({ kind: "new", recipe: open })} onClose={close} />}
    {sheet.kind === "new" && <BookForm used={mine.map(b => b.cover)} dish={sheet.recipe} recipes={kitchen.recipes} isSharing={isSharing} onSave={editBook} onClose={close} />}
    {sheet.kind === "edit" && book && <BookForm used={[]} book={book} recipes={kitchen.recipes} isSharing={isSharing} onSave={editBook} onClose={close} />}
    {sheet.kind === "choose" && book && <ChooseDishes book={book} recipes={kitchen.recipes} onSave={editBook} onClose={close} />}
  </>;

  const { write } = place;
  if (write === "new" || (open && (write === "copy" || (write === "edit" && open.from === "you")))) return (
    <RecipeForm key={write + open?.id} title={write === "new" ? "New recipe" : write === "edit" ? "Edit recipe" : "Your version"} start={open} draftKey={["beseder.recipe-draft.v2", storageScope, write, open?.id].join(":")} onClose={() => go({})}
      isFull={write !== "edit" && (all?.filter(r => r.from === "you").length ?? 0) >= MAX_RECIPES} isSharing={isSharing} sharedBooks={write === "edit" ? mine.filter(b => b.seenBy === "shared" && b.recipeIds.includes(open!.id)).map(b => b.name) : []}
      onSave={(recipe, seenBy) => save(write === "edit" && open ? { action: "change", id: open.id, recipe, seenBy } : { action: "add", recipe, seenBy, basedOn: write === "copy" ? open?.id : undefined })} />
  );
  if (open && place.cook) return <CookingView key={open.id} recipe={open} storageScope={storageScope} times={timesOf(open)} isPicked={open.id in sizes} onTimes={setTimes(open)} onClose={() => go({}, true)} />;
  if (open) return <><RecipeView key={open.id} recipe={open} onOpen={id => go({ recipe: id })} times={timesOf(open)} onTimes={setTimes(open)} onCook={() => go({ cook: "1" })} isSharing={isSharing} inBooks={mine.filter(b => b.recipeIds.includes(open.id)).map(b => b.name)} onBack={() => go({ recipe: null }, true)} onAdd={() => setSheet({ kind: "meal", recipe: open })} onStar={() => star(open)} onBooks={() => setSheet(mine.length ? { kind: "books", recipe: open } : { kind: "new", recipe: open })} onEdit={() => go({ write: "edit" })} onCopy={() => go({ write: "copy" })} onRemove={() => save({ action: "remove", id: open.id })} />{sheets}</>;
  const opened = !all ? null : book ? { book, name: book.name, cover: book.cover, lettering: book.lettering, empty: book.from === "you" ? "A brand new cookbook. What goes in first?" : "Nothing in it yet.", recipes: book.recipeIds.flatMap(id => all.filter(r => r.id === id)) }
    : place.book === STARRED ? { name: "Starred", cover: "stars" as const, lettering: "classic" as const, empty: "Tap the star on any dish to keep it here.", recipes: all.filter(r => r.starred) } : null;
  if (opened) return (
    <><BookPage {...opened} onWrite={() => go({ write: "new" })} isSharing={isSharing} by={bookBy} onBy={setBookBy} onBack={() => go({ book: null }, true)} onEdit={() => setSheet({ kind: "edit" })} onChoose={() => setSheet({ kind: "choose" })} onOpen={id => go({ recipe: id })} onStar={star} />{sheets}</>
  );
  const isBrowse = place.tab === "browse", own = inKitchen(all ?? [], books), beseders = all?.filter(r => r.from === "sample") ?? [], recipes = isBrowse ? beseders : own;
  const list = { isSharing, spots: rowSpots.current[place.tab ?? "kitchen"], onOpen: (id: string) => go({ recipe: id }), onStar: star };
  const shelf = { books, starred: all?.filter(r => r.starred).length ?? 0, isSharing, onOpen: (id: string) => go({ book: id, recipe: null }), onNew: () => setSheet({ kind: "new" }) };
  if (all && place.all && !place.recipe && !place.book) return <><AllBooks {...shelf} onBack={() => go({ all: null }, true)} />{sheets}</>;
  const by: By = { kind: place.kind, section: sectionName(place.section) ? place.section : null, group: place.group, sort };
  /** A new question, so the words of the last one are gone. */
  const ask = (to: Partial<Place>) => { setWords(""); go({ recipe: null, book: null, ...to }); };
  if (all && (by.kind || by.section || place.find) && !place.recipe && !place.book) return <><Finder recipes={recipes} others={isBrowse ? [] : beseders.filter(r => !own.includes(r))} books={isBrowse ? [] : books} words={words} by={by} onWords={setWords} onBook={shelf.onOpen} onBrowse={() => go({ tab: "browse" })}
    onChange={({ sort: next, ...to }) => { if (next) setSort(next); else go(to); }}
    onBack={now => go(now.group ? { group: null } : now.section ? { section: null, group: null } : { kind: null, find: null, group: null }, true)} {...list} />{sheets}</>;
  const meal = plan?.meals.find(m => m.id === place.for);
  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Cookbook"><Button size="sm" className="gap-1" onClick={() => go({ recipe: null, write: "new" })}><Plus className="h-4 w-4" aria-hidden="true" />New recipe</Button></PageHeader>
      <SegmentedTabs value={place.tab ?? "kitchen"} onValueChange={tab => go({ ...NOWHERE, for: place.for, tab: tab === "browse" ? tab : null })} options={[{ value: "kitchen", label: "My kitchen" }, { value: "browse", label: "Browse" }]} className="flex [&>button]:flex-1" />
      {failed ? <Card className="flex items-center justify-between gap-3 p-4 text-sm text-text"><p>The recipes didn’t load.</p><Button size="sm" variant="secondary" onClick={load}>Try again</Button></Card>
        : !all ? <p role="status" className="py-6 text-sm text-text-muted">Loading the recipes…</p> : <>
        {(place.recipe || place.book) && <p role="status" className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-text">That {place.recipe ? "recipe" : "cookbook"} isn’t here anymore.</p>}
        {meal && <p className="text-base font-semibold text-text">Pick something for {meal.label}</p>}
        <KitchenHome recipes={recipes} onSearch={() => ask({ find: "1" })} onNarrow={ask} {...list}>
          {isBrowse ? !shelf.starred && <p className="text-sm text-text-muted">Tap the star on a dish to keep it in your kitchen.</p> : <>
            <BookShelf {...shelf} onAll={() => go({ all: "1" })} />
            {!own.length && <Card className="space-y-3 p-5 text-center"><p className="text-base text-text">Your kitchen is empty. Write a recipe of your own, or star what you like in Browse and it shows up here.</p><Button variant="secondary" onClick={() => go({ tab: "browse" })}>Browse recipes</Button></Card>}
          </>}
        </KitchenHome>
      </>}
      {sheets}
    </div>
  );
}
