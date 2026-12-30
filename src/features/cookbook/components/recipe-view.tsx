"use client";

import { useRef, useState } from "react";
import { BookOpen, BookPlus, CalendarPlus, CookingPot, Copy, Pencil, Printer, Share, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconLinks } from "@/components/ui/icon-links";
import { PageHeader } from "@/components/ui/page-bar";
import { cn } from "@/lib/cn";
import type { Cookbook } from "../lib/books";
import { aboutText, makerOf, recipeText, scaled, type Recipe } from "../lib/recipe";
import { DishArt } from "./dish-art";
import { Maker, SEEN_WORDS, SeenIcon } from "./dish-card";
import { DishRow, type RowSpots } from "./dish-row";
import { BookLink } from "./from-book";
import { IngredientText, ingredientRow, noteBox, PartTitle, StepRow, titleText } from "./recipe-page";
import { Servings, writtenFor } from "./servings";

interface Props { recipe: Recipe; isSharing: boolean; /** The cookbook it comes from, and what else is in it. */ home?: Cookbook; more: readonly Recipe[]; onBook: (id: string) => void; onStarOther: (recipe: Recipe) => void; /** Their cookbooks it is in. */ inBooks: readonly string[]; onOpen: (id: string) => void; times: number; onTimes: (times: number) => void; onCook: () => void; onStar: () => void; onBooks: () => void; onBack: () => void; onAdd: () => void; onEdit: () => void; onCopy: () => void; onRemove: () => Promise<boolean> }

export function RecipeView({ recipe, home, more, onBook, onStarOther, isSharing, inBooks, onOpen, times, onTimes, onCook, onStar, onBooks, onBack, onAdd, onEdit, onCopy, onRemove }: Props) {
  /** For as many people as they picked. What they send or print is for that many too. */
  const r = scaled(recipe, times);
  const [note, setNote] = useState("");
  const spots = useRef<RowSpots>(new Map());
  const [removing, setRemoving] = useState(false);
  async function send() {
    const text = recipeText(r);
    if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; }
    await navigator.clipboard.writeText(text).then(() => setNote("Copied. Paste it into a message."), () => setNote("Couldn’t copy it."));
  }
  return (
    <article className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader className="print:hidden" title={r.title} back={{ label: "Back to the cookbook", onClick: onBack }}>{r.from === "you" && <Button size="sm" variant="ghost" aria-label="Edit recipe" onClick={onEdit}><Pencil className="h-5 w-5" aria-hidden="true" /></Button>}</PageHeader>
      {r.from === "sample" && <p role="note" className="print:hidden rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-text">From Beseder. Nobody has cooked it from these exact words yet, so taste as you go. Check greens and packages the way you always do.</p>}
      {r.far && r.from !== "sample" && <p role="note" className="print:hidden rounded-2xl border border-line bg-canvas px-4 py-3 text-sm text-text">{r.from} posted this. Beseder doesn’t check the recipes people post or their kashrus.</p>}
      <Card className="overflow-hidden print:rounded-none print:border-0 print:shadow-none">
        <DishArt dish={r} className="h-48 pb-3 pt-5 print:hidden" />
        <div className="space-y-8 p-4 pb-6 sm:p-6 print:space-y-5 print:p-0">
          <div>
            <h2 className={cn(titleText, "break-words")}>{r.title}</h2>
            <p className="mt-2 text-base text-text">{aboutText(r)}</p>
            {r.credit && <p className="mt-1 break-words text-base text-text-muted">From {r.credit.replace(/^My\b/, "my")}</p>}
            <div className="mt-3 flex print:hidden items-center gap-4">{(!home || r.from === "you") && <Maker from={r.from} />}{r.from === "you" && isSharing && <span className="flex items-center gap-1 text-sm text-text-muted"><SeenIcon seenBy={r.seenBy} /><span aria-hidden="true">{SEEN_WORDS[r.seenBy]}</span></span>}</div>
            {r.basedOn && (
              <button type="button" onClick={() => onOpen(r.basedOn!.id)} className="mt-1 min-h-11 text-left text-sm text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand print:hidden">
                {r.from === "you" ? "Your version of " : "Based on "}<span className="font-semibold text-brand">{r.basedOn.title}</span>{r.basedOn.from === "you" ? "" : ` from ${makerOf(r.basedOn)}`}
              </button>
            )}
            {home && <div className="mt-4 print:hidden"><BookLink book={home} onOpen={() => onBook(home.id)} /></div>}
            <div className="mt-4 space-y-2 print:hidden">
              <Button className="w-full gap-2" onClick={onCook}><CookingPot className="h-5 w-5" aria-hidden="true" />Start cooking</Button>
              <IconLinks tiles links={[
                { label: r.stars ? `${r.stars}` : "Star", name: `Star ${r.title}${r.stars ? `, ${r.stars} so far` : ""}`, icon: Star, on: r.starred, onClick: onStar },
                { label: inBooks.length ? "In a cookbook" : "Cookbook", name: !inBooks.length ? "Add to a cookbook" : inBooks.length === 1 ? `In ${inBooks[0]}` : `In ${inBooks.length} cookbooks`, icon: inBooks.length ? BookOpen : BookPlus, onClick: onBooks },
                { label: "Meal", name: "Add to a Shabbos meal", icon: CalendarPlus, onClick: onAdd },
                { label: "Send", icon: Share, onClick: send },
              ]} />
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2"><PartTitle>Ingredients</PartTitle><Servings recipe={recipe} times={times} onTimes={onTimes} /></div>
            <ul className="mt-1 divide-y divide-line/60">{r.ingredients.map((i, n) => <li key={n} className={cn(ingredientRow, "py-2.5 text-text")}><IngredientText text={i} /></li>)}</ul>
          </div>
          <div>
            <PartTitle>Steps</PartTitle>
            {times !== 1 && <p className="mt-1 text-sm text-text-muted">{writtenFor(recipe)}</p>}
            <ol className="mt-3 space-y-4">{r.steps.map((s, n) => <StepRow key={n} number={n + 1}>{s}</StepRow>)}</ol>
          </div>
          {r.note && <p className={cn(noteBox, "whitespace-pre-line break-words")}>{r.note}</p>}
        </div>
      </Card>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button size="sm" variant="secondary" className="gap-2" onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden="true" />Print</Button>
        {r.from !== "you" && <Button size="sm" variant="secondary" className="gap-2" onClick={onCopy}><Copy className="h-4 w-4" aria-hidden="true" />Make my own version</Button>}
        {r.from === "you" && !removing && <Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>Delete</Button>}
      </div>
      {removing && <Card className="space-y-3 p-4"><p className="text-sm text-text">Delete this recipe? It can’t be undone. Meals that have it keep the dish’s name.</p>
        <div className="flex gap-2"><Button size="sm" variant="secondary" className="flex-1" onClick={() => setRemoving(false)}>Keep it</Button><Button size="sm" variant="destructive" className="flex-1" onClick={async () => { if (!await onRemove()) setNote("That didn’t work. Try again."); }}>Yes, delete</Button></div></Card>}
      {note && <p role="status" className="text-sm text-text">{note}</p>}
      {home && more.length > 0 && <div className="pt-3 print:hidden"><DishRow name={`More from ${home.name}`} recipes={more} spots={spots.current} isSharing={isSharing} onAll={() => onBook(home.id)} onOpen={onOpen} onStar={onStarOther} /></div>}
    </article>
  );
}
