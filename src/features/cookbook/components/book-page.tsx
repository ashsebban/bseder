"use client";

import { useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-bar";
import type { Cover, Lettering } from "../content/covers";
import { countText, type Cookbook } from "../lib/books";
import { choices, narrow, type By } from "../lib/find";
import { makerOf, type Recipe } from "../lib/recipe";
import { CoverBanner } from "./book-cover";
import { DishGrid, SEEN_WORDS, SeenIcon } from "./dish-card";
import { FilterButton, Narrow, SortPicker } from "./narrow";

/** Fewer than this fit on a screen or two, so there is nothing to narrow down. */
const MANY = 8;

interface Props { /** Left out for the ones everybody has. */ book?: Cookbook; name: string; cover: Cover; lettering: Lettering; empty: string; recipes: readonly Recipe[]; by: By; onBy: (by: By) => void; isSharing: boolean; /** Puts it in their kitchen or takes it out. Only for a cookbook from Browse. */ onKeep?: (on: boolean) => Promise<boolean>; onKitchen: () => void; onBack: () => void; onEdit: () => void; onChoose: () => void; onWrite: () => void; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
/** One mini cookbook, open. */
export function BookPage({ book, name, cover, lettering, empty, recipes, by: asked, onBy, isSharing, onKeep, onKitchen, onBack, onEdit, onChoose, onWrite, onOpen, onStar }: Props) {
  const isMine = book?.from === "you", { by } = choices(recipes, asked), found = narrow(recipes, by), many = recipes.length > MANY;
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: onBack }}>{isMine && <Button size="sm" variant="ghost" aria-label="Edit cookbook" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      <CoverBanner name={name} cover={cover} lettering={lettering} below={<><span>{countText(recipes.length)}{book && !isMine ? ` from ${makerOf(book)}` : ""}</span>{isMine && isSharing && <span className="inline-flex items-center gap-1"><SeenIcon seenBy={book.seenBy} className="h-3.5 w-3.5" /><span aria-hidden="true">{SEEN_WORDS[book.seenBy]}</span></span>}</>} />
      {book?.about && <p className="text-center text-base leading-relaxed text-text">{book.about}</p>}
      {book && onKeep && <Keep book={book} onKeep={onKeep} onKitchen={onKitchen} />}
      {!recipes.length && <p className="py-4 text-center text-base text-text">{empty}</p>}
      {isMine && <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={onChoose}>Choose dishes</Button><Button size="sm" variant="secondary" className="flex-1 gap-1" onClick={onWrite}><Plus className="h-4 w-4" aria-hidden="true" />Write a new one</Button></div>}
      {many && <Narrow recipes={recipes} by={by} onChange={change => onBy({ ...by, ...change })} />}
      {recipes.length > 0 && <section aria-labelledby="dishes-title" className="space-y-3">
        <div className="flex min-h-11 items-center justify-between gap-3"><h2 id="dishes-title" className="text-base font-bold text-text">Dishes</h2>{many && <div className="flex items-center gap-2"><SortPicker sort={by.sort} onSort={sort => onBy({ ...by, sort })} /><FilterButton recipes={recipes} by={by} onChange={change => onBy({ ...by, ...change })} /></div>}</div>
        {found.length ? <DishGrid recipes={found} isSharing={isSharing} onOpen={onOpen} onStar={onStar} /> : <p className="py-6 text-center text-base text-text-muted">No dishes like that in here.</p>}
      </section>}
    </section>
  );
}

/** Adding a cookbook brings every dish in it along. */
function Keep({ book, onKeep, onKitchen }: { book: Cookbook; onKeep: (on: boolean) => Promise<boolean>; onKitchen: () => void }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState("");
  async function keep(on: boolean) {
    setBusy(true);
    setNote(await onKeep(on) ? "" : "That didn’t work. Try again.");
    setBusy(false);
  }
  return (
    <div className="space-y-2 text-center">
      {book.kept ? <>
        <p role="status" className="flex items-center justify-center gap-1.5 text-base font-semibold text-text"><Check className="h-5 w-5 text-brand" aria-hidden="true" />It’s on your shelf, with all {book.recipeIds.length} dishes</p>
        <div className="flex gap-2"><Button variant="secondary" className="flex-1" disabled={busy} onClick={() => void keep(false)}>Take it out</Button><Button className="flex-1" onClick={onKitchen}>Go to my kitchen</Button></div>
      </> : <>
        <Button className="w-full" disabled={busy} onClick={() => void keep(true)}>{busy ? "Adding…" : "Add to my kitchen"}</Button>
        <p className="text-sm text-text-muted">Free. All {book.recipeIds.length} dishes come with it.{book.adds > 1 && ` ${book.adds} people have it.`}</p>
      </>}
      {note && <p role="alert" className="text-sm font-semibold text-destructive">{note}</p>}
    </div>
  );
}
