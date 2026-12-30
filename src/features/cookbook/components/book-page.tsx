"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-bar";
import { countText, type Cookbook } from "../lib/books";
import type { Recipe } from "../lib/recipe";
import { DishGrid, SEEN_WORDS, SeenIcon } from "./dish-card";

interface Props { /** Null is what they starred. */ book: Cookbook | null; recipes: readonly Recipe[]; isSharing: boolean; onBack: () => void; onEdit: () => void; onChoose: () => void; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
/** One mini cookbook, open. */
export function BookPage({ book, recipes, isSharing, onBack, onEdit, onChoose, onOpen, onStar }: Props) {
  const isMine = book?.from === "you", name = book?.name ?? "Starred";
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: onBack }}>{isMine && <Button size="sm" variant="ghost" aria-label="Edit cookbook" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-text-muted">
        <p className="flex min-w-0 items-center gap-3"><span>{countText(recipes.length)}{book && !isMine ? ` from ${book.from}` : ""}</span>{isMine && isSharing && <span className="inline-flex items-center gap-1"><SeenIcon seenBy={book.seenBy} /><span aria-hidden="true">{SEEN_WORDS[book.seenBy]}</span></span>}</p>
        {isMine && recipes.length > 0 && <Button size="sm" variant="secondary" onClick={onChoose}>Choose dishes</Button>}
      </div>
      {recipes.length ? <DishGrid recipes={recipes} isSharing={isSharing} onOpen={onOpen} onStar={onStar} />
        : <div className="space-y-4 rounded-2xl border border-dashed border-line-strong px-4 py-10 text-center text-base text-text"><p>{isMine ? "An empty cookbook. What goes in first?" : book ? "Nothing in it yet." : "Tap the star on any dish to keep it here."}</p>{isMine && <Button onClick={onChoose}>Choose dishes</Button>}</div>}
    </section>
  );
}
