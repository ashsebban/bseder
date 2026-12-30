"use client";

import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import type { Cover, Lettering } from "../content/covers";
import { countText, type Cookbook } from "../lib/books";
import { BookCover } from "./book-cover";
import { SeenIcon } from "./dish-card";

/** Books everybody has: what they starred, and the made-up dishes, once they have real ones. */
export const STARRED = "starred", SAMPLE_BOOK = "samples";

function OnShelf({ name, cover, lettering = "classic", below, onOpen }: { name: string; cover: Cover; lettering?: Lettering; below: ReactNode; onOpen: () => void }) {
  return <li className="shrink-0 snap-start"><button type="button" onClick={onOpen} className="group/book block rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-4 focus-visible:ring-offset-canvas"><BookCover name={name} cover={cover} lettering={lettering} below={below} /></button></li>;
}

/** Little cookbooks standing in a row. It slides sideways when there are more than fit. */
export function BookShelf({ books, starred, samples, isSharing, onOpen, onNew }: { books: readonly Cookbook[]; starred: number; /** 0 when they are still with the other dishes. */ samples: number; isSharing: boolean; onOpen: (id: string) => void; onNew: () => void }) {
  return (
    <section aria-labelledby="cookbooks-title">
      <h2 id="cookbooks-title" className="text-base font-bold text-text">Cookbooks</h2>
      <div className="-mx-4 md:mx-0">
        {/* Sideways only. The space above and below is for a cover that lifts: without it there is more to see than fits, and the row slides up
            and down under a finger. */}
        <ul className="-mb-2 flex snap-x scroll-px-4 gap-3 overflow-x-auto overflow-y-hidden px-4 py-2 [scrollbar-width:none] md:px-2 [&::-webkit-scrollbar]:hidden">
          {books.map(b => <OnShelf key={b.id} name={b.name} cover={b.cover} lettering={b.lettering} onOpen={() => onOpen(b.id)} below={<>{b.from === "you" ? countText(b.recipeIds.length) : <span className="truncate">{b.from}</span>}{isSharing && b.from === "you" && <SeenIcon seenBy={b.seenBy} className="h-3 w-3" />}</>} />)}
          <OnShelf name="Starred" cover="stars" below={countText(starred)} onOpen={() => onOpen(STARRED)} />
          {samples > 0 && <OnShelf name="Samples" cover="stripes" below={countText(samples)} onOpen={() => onOpen(SAMPLE_BOOK)} />}
          <li className="shrink-0 snap-start"><button type="button" onClick={onNew} className="flex h-40 w-[7.75rem] flex-col items-center justify-center gap-1 rounded-l-[4px] rounded-r-lg border-2 border-dashed border-line-strong px-2 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Plus className="h-6 w-6" aria-hidden="true" />New cookbook</button></li>
        </ul>
        {/* The shelf they stand on. */}
        <div aria-hidden="true" className="relative h-2 border-y border-line bg-surfaceMuted shadow-soft md:rounded-sm" />
      </div>
    </section>
  );
}
