"use client";

import type { ReactNode } from "react";
import { Plus, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { countText, type Cookbook } from "../lib/books";
import { SeenIcon } from "./dish-card";

/** The one everybody has: what they starred. */
export const STARRED = "starred";
const COVERS = [["bg-brand-soft", "bg-brand"], ["bg-accent-soft", "bg-accent"], ["bg-secondary-soft", "bg-secondary"]] as const;

interface BookProps { name: string; count: number; cover: number; below?: string; corner?: ReactNode; onOpen: () => void }
function Book({ name, count, cover, below, corner, onOpen }: BookProps) {
  const [front, spine] = COVERS[cover % COVERS.length]!;
  return (
    <li className="w-32 shrink-0 snap-start">
      <button type="button" onClick={onOpen} className={cn("relative flex h-36 w-full flex-col justify-between overflow-hidden rounded-lg border border-line py-3 pl-5 pr-2.5 text-left text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", front)}>
        <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-2", spine)} />
        <span className="line-clamp-4 hyphens-auto break-words font-serif text-[15px] font-semibold leading-tight">{name}</span>
        <span className="flex items-center justify-between gap-1 text-xs"><span>{countText(count)}</span>{corner}</span>
      </button>
      {below && <p className="mt-1 truncate text-xs text-text-muted">{below}</p>}
    </li>
  );
}

/** Little cookbooks standing in a row. It slides sideways when there are more than fit. */
export function BookShelf({ books, starred, isSharing, onOpen, onNew }: { books: readonly Cookbook[]; starred: number; isSharing: boolean; onOpen: (id: string) => void; onNew: () => void }) {
  return (
    <section aria-label="Your cookbooks">
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-1 md:mx-0 md:px-1">
        <Book name="Starred" count={starred} cover={0} corner={<Star className="h-4 w-4 fill-current" aria-hidden="true" />} onOpen={() => onOpen(STARRED)} />
        {books.map((b, i) => <Book key={b.id} name={b.name} count={b.recipeIds.length} cover={i + 1} below={b.from === "you" ? undefined : `From ${b.from}`} corner={isSharing && b.from === "you" && <SeenIcon seenBy={b.seenBy} />} onOpen={() => onOpen(b.id)} />)}
        <li className="w-32 shrink-0 snap-start">
          <button type="button" onClick={onNew} className="flex h-36 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong px-2 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Plus className="h-5 w-5" aria-hidden="true" />New cookbook</button>
        </li>
      </ul>
    </section>
  );
}
