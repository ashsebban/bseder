"use client";

import { useState, type ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { SegmentedTabs } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { CHOICES, COVERS, IDEAS, LETTERING_IDS, LETTERINGS, MAX_NAME, nextCover, type Cover, type Lettering } from "../content/covers";
import { fits, privateIn, type BookAction, type Cookbook, type SeenBy } from "../lib/books";
import { search } from "../lib/find";
import { makerOf, type Recipe } from "../lib/recipe";
import { atNight, BookCover, CoverPattern, letteringStyle } from "./book-cover";

const box = "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
type Save = (body: BookAction) => Promise<boolean>;
const FAILED = "That didn’t save. Try again.";
const names = (dishes: readonly Recipe[]) => dishes.map(d => d.title).join(", ");

/** A private dish can't go in a shared cookbook, so ask before sharing it. */
function AskToShare({ dishes, book, yes, busy, onYes, onNo }: { dishes: readonly Recipe[]; book: string; yes: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-line-strong p-4 text-base text-text">
      <p><strong>{names(dishes)}</strong> {dishes.length === 1 ? "is" : "are"} private, and “{book}” is shared. To be in it, {dishes.length === 1 ? "it has" : "they have"} to be shared too.</p>
      <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" disabled={busy} onClick={onNo}>Keep private</Button><Button size="sm" className="flex-1" disabled={busy} onClick={onYes}>{yes}</Button></div>
    </div>
  );
}

/** Names a cookbook, dresses it, and says who sees it. The book at the top is the one they are making. `dish` goes in a new one right away. */
export function BookForm({ book, dish, used, recipes, isSharing, onSave, onClose }: { book?: Cookbook; dish?: Recipe; /** Covers on the shelf already. */ used: readonly Cover[]; recipes: readonly Recipe[]; isSharing: boolean; onSave: Save; onClose: () => void }) {
  const [name, setName] = useState(book?.name ?? "");
  const [cover, setCover] = useState<Cover>(() => book?.cover ?? nextCover(used));
  const [lettering, setLettering] = useState<Lettering>(book?.lettering ?? "classic");
  const left = MAX_NAME - name.length;
  const [seenBy, setSeenBy] = useState<SeenBy>(book?.seenBy ?? "me");
  const [ask, setAsk] = useState<Recipe[]>([]);
  const [removing, setRemoving] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const recipeIds = book?.recipeIds ?? (dish ? [dish.id] : []);
  async function send(body: BookAction) {
    setBusy(true);
    setProblem("");
    if (!await onSave(body)) { setProblem(FAILED); setBusy(false); }
  }
  function save(share?: boolean) {
    if (!name.trim()) return setProblem("Give it a name first.");
    const hidden = seenBy === "shared" ? privateIn(recipes, recipeIds) : [];
    if (hidden.length && !share) return setAsk(hidden);
    void send(book ? { action: "change", id: book.id, name, cover, lettering, seenBy, share } : { action: "add", name, cover, lettering, seenBy, recipeIds, share });
  }
  return (
    <ResponsiveDialog open onClose={onClose} title={book ? "Edit cookbook" : "New cookbook"} footer={!ask.length && !removing && <>
      {problem && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy} onClick={() => save()}>{busy ? "Saving…" : book ? "Save" : "Make it"}</Button>
    </>}>
      {ask.length > 0 ? <AskToShare dishes={ask} book={name.trim()} yes={ask.length === 1 ? "Share it too" : "Share them too"} busy={busy} onYes={() => save(true)} onNo={() => { setAsk([]); setSeenBy("me"); }} />
        : removing && book ? <div className="space-y-3 text-base text-text"><p>Delete “{book.name}”? The dishes in it stay in your cookbook.{book.adds > 0 && " It also goes away for everyone who added it."}</p>
          {problem && <p role="alert" className="text-sm font-semibold text-destructive">{problem}</p>}
          <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={() => setRemoving(false)}>Keep it</Button><Button size="sm" variant="destructive" className="flex-1" disabled={busy} onClick={() => void send({ action: "remove", id: book.id })}>Yes, delete</Button></div></div>
        : <div className="space-y-4">
          <div className="flex justify-center py-1"><BookCover name={name.trim() || "Your cookbook"} cover={cover} lettering={lettering} /></div>
          <label className="block space-y-1 text-sm font-semibold text-text"><span className="flex justify-between gap-2">Name{left <= 10 && <span role="status" className="font-normal text-text-muted">{left ? `${left} letters left` : "That’s as long as it can be"}</span>}</span><input aria-label="Name" className={cn(box, "font-normal")} maxLength={MAX_NAME} enterKeyHint="done" value={name} onChange={e => { setProblem(""); setName(e.target.value); }} onKeyDown={e => { if (e.key === "Enter") save(); }} /></label>
          {!book && !name && <div role="group" aria-label="Ideas" className="flex flex-wrap gap-2">{IDEAS.map(i => <button key={i.name} type="button" onClick={() => { setName(i.name); setCover(i.cover); setLettering(i.lettering); }} className="min-h-11 rounded-full border border-dashed border-line-strong px-4 text-sm font-semibold text-brand">{i.name}</button>)}</div>}
          <fieldset><legend className="text-sm font-semibold text-text">Cover <span className="font-normal text-text-muted">{COVERS[cover].name}</span></legend>
            <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">{CHOICES.map(c => (
              <button key={c} type="button" aria-label={COVERS[c].name} aria-pressed={c === cover} onClick={() => setCover(c)} className={cn("flex aspect-square min-h-11 w-full items-center rounded-full p-0.5 ring-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand", c === cover ? "ring-brand" : "ring-transparent")}>
                <CoverPattern cover={c} scale={0.72} className={cn("aspect-square w-full rounded-full border border-line", c !== "theme" && atNight)} />
              </button>
            ))}</div></fieldset>
          <fieldset><legend className="text-sm font-semibold text-text">Lettering</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">{LETTERING_IDS.map(l => (
              <button key={l} type="button" aria-pressed={l === lettering} onClick={() => setLettering(l)} style={letteringStyle(l, LETTERINGS[l].sizes[0] * 1.1)} className={cn("min-h-11 rounded-lg border px-2 text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", l === lettering ? "border-brand bg-brand-soft" : "border-line")}>{LETTERINGS[l].name}</button>
            ))}</div></fieldset>
          {(isSharing || book?.isPublished) && <div className="space-y-1"><p className="text-sm font-semibold text-text">Who can see it</p>
            <SegmentedTabs className="w-full [&>button]:flex-1" value={seenBy} onValueChange={setSeenBy} options={[{ value: "me", label: "Private" }, { value: "shared", label: book?.isPublished ? "Everyone" : "Shared" }]} />
            <p className="text-sm text-text-muted">{seenBy === "me" ? book?.isPublished ? "Only you. It leaves Browse, and the kitchens of people who added it." : "Only you." : book?.isPublished ? "Anyone can find it in Browse." : "Everyone on your Shabbos plan. Private dishes can’t go in it."}</p></div>}
          {book && <Button size="sm" variant="ghost" className="-ml-3" onClick={() => setRemoving(true)}>Delete this cookbook</Button>}
        </div>}
    </ResponsiveDialog>
  );
}

function Tick({ on, disabled, onChange, children }: { on: boolean; disabled?: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <li><label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-base leading-6 text-text">
      <input type="checkbox" className="peer sr-only" checked={on} disabled={disabled} onChange={onChange} />
      <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", on ? "border-brand bg-brand text-onBrand" : "border-line-strong")}>{on && <Check className="h-4 w-4" />}</span>
      <span className="min-w-0 flex-1 break-words">{children}</span>
    </label></li>
  );
}

/** From a dish: which cookbooks it is in. */
export function PutInBooks({ recipe, books, onSave, onNew, onClose }: { recipe: Recipe; books: readonly Cookbook[]; onSave: Save; onNew: () => void; onClose: () => void }) {
  const [ask, setAsk] = useState<Cookbook | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function put(book: Cookbook, on: boolean, share?: boolean) {
    if (on && !share && !fits(recipe, book)) return setAsk(book);
    setBusy(true);
    setProblem(await onSave({ action: "dishes", id: book.id, add: on ? [recipe.id] : [], remove: on ? [] : [recipe.id], share }) ? "" : FAILED);
    setBusy(false);
    setAsk(null);
  }
  return (
    <ResponsiveDialog open onClose={onClose} title="Add to a cookbook" description={recipe.title} footer={!ask && <Button variant="secondary" className="w-full gap-1" onClick={onNew}><Plus className="h-4 w-4" aria-hidden="true" />New cookbook</Button>}>
      {ask ? <AskToShare dishes={[recipe]} book={ask.name} yes="Share and add" busy={busy} onYes={() => void put(ask, true, true)} onNo={() => setAsk(null)} /> : <>
        <ul className="divide-y divide-line/60">{books.map(b => { const on = b.recipeIds.includes(recipe.id); return <Tick key={b.id} on={on} disabled={busy} onChange={() => void put(b, !on)}>{b.name}</Tick>; })}</ul>
        {problem && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{problem}</p>}
      </>}
    </ResponsiveDialog>
  );
}

/** From a cookbook: which dishes are in it. */
export function ChooseDishes({ book, recipes, onSave, onClose }: { book: Cookbook; recipes: readonly Recipe[]; onSave: Save; onClose: () => void }) {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set(book.recipeIds));
  const [words, setWords] = useState("");
  const [ask, setAsk] = useState<Recipe[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function save(share?: boolean) {
    const hidden = book.seenBy === "shared" ? privateIn(recipes, [...chosen]) : [];
    if (hidden.length && !share) return setAsk(hidden);
    setBusy(true);
    if (await onSave({ action: "dishes", id: book.id, add: [...chosen].filter(i => !book.recipeIds.includes(i)), remove: book.recipeIds.filter(i => !chosen.has(i)), share })) return onClose();
    setProblem(FAILED);
    setBusy(false);
    setAsk([]);
  }
  function toggle(id: string) { const next = new Set(chosen); if (!next.delete(id)) next.add(id); setChosen(next); }
  return (
    <ResponsiveDialog open onClose={onClose} title={`Dishes in ${book.name}`} footer={!ask.length && <>
      {problem && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Done"}</Button>
    </>}>
      {ask.length ? <AskToShare dishes={ask} book={book.name} yes={ask.length === 1 ? "Share and add" : "Share and add them"} busy={busy} onYes={() => void save(true)} onNo={() => { setChosen(new Set([...chosen].filter(i => !ask.some(d => d.id === i)))); setAsk([]); }} /> : <>
        {recipes.length > 8 && <input type="search" aria-label="Search dishes" placeholder="Search a dish or an ingredient" className={box} value={words} onChange={e => setWords(e.target.value)} />}
        <ul className="divide-y divide-line/60">{search(recipes, words).map(r => <Tick key={r.id} on={chosen.has(r.id)} onChange={() => toggle(r.id)}>{r.title}{r.from !== "you" && <span className="block text-sm text-text-muted">{makerOf(r)}</span>}</Tick>)}</ul>
      </>}
    </ResponsiveDialog>
  );
}
