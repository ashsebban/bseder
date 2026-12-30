"use client";

import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-bar";
import type { Cover } from "../content/covers";
import { countText, type Cookbook } from "../lib/books";
import type { Recipe } from "../lib/recipe";
import { CoverPattern, Label } from "./book-cover";
import { DishGrid, SEEN_WORDS, SeenIcon } from "./dish-card";

interface Props { /** Left out for the ones everybody has. */ book?: Cookbook; name: string; cover: Cover; empty: string; recipes: readonly Recipe[]; isSharing: boolean; onBack: () => void; onEdit: () => void; onChoose: () => void; onWrite: () => void; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
/** One mini cookbook, open. */
export function BookPage({ book, name, cover, empty, recipes, isSharing, onBack, onEdit, onChoose, onWrite, onOpen, onStar }: Props) {
  const isMine = book?.from === "you";
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-4">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: onBack }}>{isMine && <Button size="sm" variant="ghost" aria-label="Edit cookbook" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      <CoverPattern cover={cover} scale={1.25} className="flex min-h-40 items-center justify-center rounded-2xl px-6 py-6">
        <Label className="max-w-full">
          <span className="block min-w-40 break-words px-4 pt-1 font-serif text-2xl font-semibold leading-tight">{name}</span>
          <span className="flex items-center justify-center gap-3 px-4 pb-1 pt-1.5 text-sm text-[#6E5D50]"><span>{countText(recipes.length)}{book && !isMine ? ` from ${book.from}` : ""}</span>{isMine && isSharing && <span className="inline-flex items-center gap-1"><SeenIcon seenBy={book.seenBy} className="h-3.5 w-3.5" /><span aria-hidden="true">{SEEN_WORDS[book.seenBy]}</span></span>}</span>
        </Label>
      </CoverPattern>
      {!recipes.length && <p className="py-4 text-center text-base text-text">{empty}</p>}
      {isMine && <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={onChoose}>Choose dishes</Button><Button size="sm" variant="secondary" className="flex-1 gap-1" onClick={onWrite}><Plus className="h-4 w-4" aria-hidden="true" />Write a new one</Button></div>}
      {recipes.length > 0 && <DishGrid recipes={recipes} isSharing={isSharing} onOpen={onOpen} onStar={onStar} />}
    </section>
  );
}
