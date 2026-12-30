"use client";

import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-bar";
import type { Cover, Lettering } from "../content/covers";
import { countText, type Cookbook } from "../lib/books";
import type { Filters, Recipe } from "../lib/recipe";
import { CoverBanner } from "./book-cover";
import { SEEN_WORDS, SeenIcon } from "./dish-card";
import { DishList } from "./dish-list";

interface Props { /** Left out for the ones everybody has. */ book?: Cookbook; name: string; cover: Cover; lettering: Lettering; empty: string; recipes: readonly Recipe[]; filters: Filters; onFilters: (filters: Filters) => void; isSharing: boolean; onBack: () => void; onEdit: () => void; onChoose: () => void; onWrite: () => void; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
/** One mini cookbook, open. */
export function BookPage({ book, name, cover, lettering, empty, recipes, filters, onFilters, isSharing, onBack, onEdit, onChoose, onWrite, onOpen, onStar }: Props) {
  const isMine = book?.from === "you";
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: onBack }}>{isMine && <Button size="sm" variant="ghost" aria-label="Edit cookbook" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      <CoverBanner name={name} cover={cover} lettering={lettering} below={<><span>{countText(recipes.length)}{book && !isMine ? ` from ${book.from}` : ""}</span>{isMine && isSharing && <span className="inline-flex items-center gap-1"><SeenIcon seenBy={book.seenBy} className="h-3.5 w-3.5" /><span aria-hidden="true">{SEEN_WORDS[book.seenBy]}</span></span>}</>} />
      {!recipes.length && <p className="py-4 text-center text-base text-text">{empty}</p>}
      {isMine && <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={onChoose}>Choose dishes</Button><Button size="sm" variant="secondary" className="flex-1 gap-1" onClick={onWrite}><Plus className="h-4 w-4" aria-hidden="true" />Write a new one</Button></div>}
      {recipes.length > 0 && <DishList title="Dishes" recipes={recipes} filters={filters} onFilters={onFilters} empty={empty} isSharing={isSharing} onOpen={onOpen} onStar={onStar} />}
    </section>
  );
}
