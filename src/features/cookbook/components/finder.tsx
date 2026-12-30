"use client";

import { useLayoutEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-bar";
import { countText, type Cookbook } from "../lib/books";
import { choices, EVERYTHING, narrow, picksIn, search, type By } from "../lib/find";
import { KINDS, makerOf } from "../lib/recipe";
import { sectionName, sectionsOf } from "../lib/sections";
import { FoundBooks } from "./book-shelf";
import { DishGrid, type Dishes } from "./dish-card";
import { DishRow, type RowSpots } from "./dish-row";
import { FilterButton, Narrow, SortPicker } from "./narrow";
import { SectionTiles } from "./section-tiles";

/** Looks like the box it opens. */
export function SearchButton({ onClick }: { onClick: () => void }) {
  return <button type="button" aria-label="Search recipes" onClick={onClick} className="flex min-h-12 w-full items-center gap-2 rounded-lg border border-line bg-surface px-3 text-left text-base text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><Search className="h-5 w-5 shrink-0" aria-hidden="true" />Search dishes and cookbooks</button>;
}

/** Rows only help when there is something to slide past. */
const FEW = 6;
/** From Browse, under what they have themselves. */
const TASTE = 4;

interface Props extends Dishes { /** The cookbooks whose dishes can be picked by themselves. */ from: readonly Cookbook[]; hasOwn: boolean; /** What is in Browse, while they look in their own kitchen. */ others: Dishes["recipes"]; books: readonly Cookbook[]; words: string; by: By; spots: RowSpots; onWords: (words: string) => void; onChange: (change: Partial<By>) => void; onBook: (id: string) => void; onBrowse: () => void; /** With what is really picked, so every step back changes something. */ onBack: (by: By) => void }
/** One page for finding a dish: words, narrowing down, or both. Before there is either, the sections, for someone who doesn't know what they want yet. */
export function Finder({ recipes, others: elsewhere, books, from, hasOwn, words, by: asked, spots, onWords, onChange, onBook, onBrowse, onBack, ...rest }: Props) {
  const box = useRef<HTMLInputElement>(null), wanted = words.trim().toLowerCase();
  // Right away, while it still counts as their tap: only then does a phone open its keyboard. Coming back to an answer, or to a section, doesn't.
  const isSearch = !picksIn(asked);
  // Only from one of their cookbooks, or only starred, is a question about their own kitchen.
  const others = asked.whose ? [] : elsewhere;
  useLayoutEffect(() => { if (isSearch && !box.current?.value) box.current?.focus(); }, [isSearch]);
  const here = search(recipes, words), there = search(others, words), both = [...here, ...there], { by } = choices(both, asked, from);
  const found = narrow(here, by, from), more = narrow(there, by), foundBooks = wanted ? books.filter(b => `${b.name} ${makerOf(b)}`.toLowerCase().includes(wanted)) : [];
  const name = by.group ?? sectionName(by.section) ?? (by.kind ? `${KINDS[by.kind]} dishes` : isSearch ? "Search" : "Dishes");
  const rows = wanted || by.group || found.length <= FEW ? [] : by.section ? sectionsOf(found)[0]?.groups.map(g => ({ ...g, change: { group: g.name } })) ?? [] : sectionsOf(found).map(s => ({ ...s, change: { section: s.id } }));
  const isStart = !wanted && isSearch;
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: () => onBack(by) }} />
      <div className="flex gap-2"><label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface px-3 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input ref={box} type="search" aria-label="Search recipes" placeholder={isSearch ? "Potato, soup, Mom’s…" : `Search in ${name.toLowerCase()}`} enterKeyHint="search" value={words} onChange={e => onWords(e.target.value)} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} className="min-w-0 flex-1 bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      </label><FilterButton recipes={both} here={others.length ? here : undefined} books={from} hasOwn={hasOwn} by={by} onChange={onChange} /></div>
      {isStart ? <SectionTiles recipes={both} onSection={section => onChange({ section })} /> : <>
        <Narrow recipes={both} books={from} by={by} onChange={onChange} />
        {foundBooks.length > 0 && <FoundBooks books={foundBooks} isSharing={rest.isSharing} onOpen={onBook} />}
        {rows.length > 1 ? rows.map(r => <DishRow key={r.name} name={r.name} recipes={r.dishes} spots={spots} onAll={() => onChange(r.change)} {...rest} />)
          : found.length ? <><div className="flex min-h-11 items-center justify-between gap-3"><p role="status" className="text-sm text-text-muted">{countText(found.length)}</p>{found.length > 1 && <SortPicker sort={by.sort} onSort={sort => onChange({ sort })} />}</div><DishGrid recipes={found} {...rest} /></>
          : <div className="space-y-3 py-6 text-center text-base text-text-muted"><p>{more.length ? "Nothing like that in your kitchen yet." : wanted ? "Nothing matches. Try another word." : "Nothing like that here yet."}</p>
            {!more.length && !!picksIn(by) && <Button size="sm" variant="secondary" onClick={() => onChange({ ...EVERYTHING, sort: by.sort })}>{wanted ? "Look in everything" : "Start over"}</Button>}</div>}
        {more.length > 0 && <section aria-labelledby="more-title" className="space-y-3 pt-3">
          <h2 id="more-title" className="text-base font-bold text-text">In Browse</h2>
          <DishGrid recipes={more.slice(0, TASTE)} {...rest} />
          {more.length > TASTE && <Button variant="secondary" className="w-full" onClick={onBrowse}>See all {more.length} in Browse</Button>}
        </section>}
      </>}
    </section>
  );
}
