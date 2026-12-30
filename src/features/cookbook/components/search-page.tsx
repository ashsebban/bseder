"use client";

import { useLayoutEffect, useRef } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/ui/page-bar";
import type { Cookbook } from "../lib/books";
import { search, type Filters } from "../lib/recipe";
import { sectionsOf } from "../lib/sections";
import { FoundBooks } from "./book-shelf";
import { CourseArt } from "./course-art";
import type { Dishes } from "./dish-card";
import { DishList } from "./dish-list";

/** Looks like the box it opens. */
export function SearchButton({ onClick }: { onClick: () => void }) {
  return <button type="button" aria-label="Search recipes" onClick={onClick} className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-base text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Search className="h-5 w-5 shrink-0" aria-hidden="true" />Search dishes and cookbooks</button>;
}

interface Props extends Dishes { books: readonly Cookbook[]; words: string; onWords: (words: string) => void; filters: Filters; onFilters: (filters: Filters) => void; onBook: (id: string) => void; onSection: (id: string) => void; onBack: () => void }
/** Dishes and cookbooks by their words. Before there are any, the sections, for someone who doesn't know what they want yet. */
export function SearchPage({ books, words, onWords, filters, onFilters, onBook, onSection, onBack, recipes, ...rest }: Props) {
  const box = useRef<HTMLInputElement>(null), wanted = words.trim().toLowerCase();
  // Right away, while it still counts as their tap: only then does a phone open its keyboard. Coming back to an answer doesn't.
  useLayoutEffect(() => { if (!box.current?.value) box.current?.focus(); }, []);
  const foundBooks = wanted ? books.filter(b => b.name.toLowerCase().includes(wanted)) : [];
  return (
    <section aria-label="Search" className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title="Search" back={{ label: "Back to the cookbook", onClick: onBack }} />
      <label className="flex min-h-12 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input ref={box} type="search" aria-label="Search recipes" placeholder="Potato, soup, Mom’s…" enterKeyHint="search" value={words} onChange={e => onWords(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} className="min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </label>
      {wanted ? <>
        {foundBooks.length > 0 && <FoundBooks books={foundBooks} isSharing={rest.isSharing} onOpen={onBook} />}
        <DishList title="Dishes" recipes={search(recipes, words)} filters={filters} onFilters={onFilters} empty={foundBooks.length ? "No dishes match, only cookbooks." : "Nothing matches. Try another word."} {...rest} />
      </> : <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{sectionsOf(recipes).map(s => (
        <li key={s.id}><button type="button" onClick={() => onSection(s.id)} className="flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface pr-3 text-left text-base font-semibold leading-tight text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <CourseArt course={s.dishes[0]!.course} className="min-h-16 w-14 shrink-0 self-stretch" iconClassName="h-7 w-7" /><span className="min-w-0 break-words py-2">{s.name}</span>
        </button></li>
      ))}</ul>}
    </section>
  );
}
