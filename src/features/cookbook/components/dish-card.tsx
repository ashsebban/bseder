"use client";

import { Lock, Star, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { SeenBy } from "../lib/books";
import { KINDS, makerOf, timeText, type Recipe } from "../lib/recipe";
import { CourseArt } from "./course-art";

export const SEEN_WORDS: Record<SeenBy, string> = { me: "Private", shared: "Shared" };
export function SeenIcon({ seenBy, className = "h-4 w-4" }: { seenBy: SeenBy; className?: string }) {
  const Icon = seenBy === "me" ? Lock : Users;
  return <Icon role="img" aria-label={SEEN_WORDS[seenBy]} className={cn("shrink-0", className)} />;
}
export function StarButton({ recipe: r, onStar, className }: { recipe: Pick<Recipe, "title" | "stars" | "starred">; onStar: () => void; className?: string }) {
  return (
    <button type="button" aria-pressed={r.starred} aria-label={`Star ${r.title}${r.stars ? `, ${r.stars} so far` : ""}`} onClick={onStar}
      className={cn("inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border border-line bg-surface px-3 text-sm font-semibold tabular-nums text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", className)}>
      <Star className={cn("h-5 w-5 text-brand", r.starred && "fill-brand")} aria-hidden="true" />{r.stars > 0 && r.stars}
    </button>
  );
}
/** Whose it is. */
export function Maker({ from, className }: { from: string; className?: string }) {
  const name = makerOf({ from });
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-sm text-text-muted", className)}>
      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-xs font-bold text-text">{name[0]!.toUpperCase()}</span>
      <span className="truncate">{name}</span>
    </span>
  );
}

interface Props { recipe: Recipe; /** Shown on their own when they share with someone, so they can tell which are private. */ isSharing: boolean; onOpen: () => void; onStar: () => void }
export function DishCard({ recipe: r, isSharing, onOpen, onStar }: Props) {
  return (
    <Card className="relative flex h-full flex-col overflow-hidden">
      {/* To the left, clear of the star. */}
      <CourseArt course={r.course} className="h-[4.5rem] w-full justify-start pl-3" />
      <StarButton recipe={r} onStar={onStar} className="absolute right-2 top-2 z-10" />
      <div className="flex flex-1 flex-col p-3">
        {/* The button covers the whole card, so a tap anywhere but the star opens the dish. */}
        <h3 className="font-serif text-lg font-semibold leading-snug text-text"><button type="button" onClick={onOpen} className="line-clamp-4 w-full break-words text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">{r.title}</button></h3>
        <p className="mt-1 text-sm text-text-muted">{KINDS[r.kind]}{r.minutes ? `, ${timeText(r.minutes)}` : ""}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3"><Maker from={r.from} />{r.from === "you" && isSharing && <span className="text-text-muted"><SeenIcon seenBy={r.seenBy} /></span>}</div>
      </div>
    </Card>
  );
}
export function DishGrid({ recipes, isSharing, onOpen, onStar }: { recipes: readonly Recipe[]; isSharing: boolean; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }) {
  return <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{recipes.map(r => <li key={r.id}><DishCard recipe={r} isSharing={isSharing} onOpen={() => onOpen(r.id)} onStar={() => onStar(r)} /></li>)}</ul>;
}
