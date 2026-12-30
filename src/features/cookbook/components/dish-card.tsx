"use client";

import { Lock, Star, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Face } from "@/features/people/components/face";
import { cn } from "@/lib/cn";
import type { Cookbook, SeenBy } from "../lib/books";
import { KINDS, makerOf, timeText, type Recipe } from "../lib/recipe";
import { DishArt } from "./dish-art";
import { FromBook } from "./from-book";

export const SEEN_WORDS: Record<SeenBy, string> = { me: "Private", shared: "Shared" };
export function SeenIcon({ seenBy, className = "h-4 w-4" }: { seenBy: SeenBy; className?: string }) {
  const Icon = seenBy === "me" ? Lock : Users;
  return <Icon role="img" aria-label={SEEN_WORDS[seenBy]} className={cn("shrink-0", className)} />;
}
export function StarButton({ recipe: r, onStar, className }: { recipe: Pick<Recipe, "title" | "stars" | "starred">; onStar: () => void; className?: string }) {
  return (
    <button type="button" aria-pressed={r.starred} aria-label={`Star ${r.title}${r.stars ? `, ${r.stars} so far` : ""}`} onClick={onStar}
      className={cn("inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2.5 text-sm font-semibold tabular-nums text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", className)}>
      <Star className={cn("h-5 w-5 text-brand", r.starred && "fill-brand")} aria-hidden="true" />{r.stars > 0 && r.stars}
    </button>
  );
}
/** Whose it is. */
export function Maker({ from, className }: { from: string; className?: string }) {
  const name = makerOf({ from });
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-sm text-text-muted", className)}>
      <Face person={{ name }} size="sm" className="!h-6 !w-6 !text-[11px]" />
      <span className="truncate">{name}</span>
    </span>
  );
}

interface Props { recipe: Recipe; /** The cookbook it comes from. */ home?: Cookbook; /** Then a lock says which of theirs only they can see. */ isSharing: boolean; onOpen: () => void; onStar: () => void }
export function DishCard({ recipe: r, home, isSharing, onOpen, onStar }: Props) {
  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      <DishArt dish={r} className="h-28 w-full pb-1 pt-2" />
      <StarButton recipe={r} onStar={onStar} className="absolute right-0 top-0 z-10" />
      <div className="flex flex-1 flex-col p-3">
        {/* The button covers the whole card, so a tap anywhere but the star opens the dish. */}
        <h3 className="font-serif text-lg font-semibold leading-snug text-text"><button type="button" onClick={onOpen} className="line-clamp-4 w-full break-words text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{r.title}</button></h3>
        <p className="mt-1 text-sm text-text-muted">{KINDS[r.kind]}{r.minutes ? `, ${timeText(r.minutes)}` : ""}{isSharing && r.from === "you" && r.seenBy === "me" && <SeenIcon seenBy="me" className="ml-1.5 inline h-3.5 w-3.5 align-[-0.125em]" />}</p>
        {/* Where it's from: its cookbook, or else whose it is. Their own needs neither. */}
        {(home || r.from !== "you") && <div className="mt-auto pt-3">{home ? <FromBook book={home} /> : <Maker from={r.from} />}</div>}
      </div>
    </Card>
  );
}
/** What every list of dishes needs. */
export interface Dishes { recipes: readonly Recipe[]; /** The cookbook each comes from. Left out inside a cookbook. */ homes?: ReadonlyMap<string, Cookbook>; isSharing: boolean; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
export function DishGrid({ recipes, homes, isSharing, onOpen, onStar }: Dishes) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{recipes.map(r => <li key={r.id}><DishCard recipe={r} home={homes?.get(r.id)} isSharing={isSharing} onOpen={() => onOpen(r.id)} onStar={() => onStar(r)} /></li>)}</ul>;
}
