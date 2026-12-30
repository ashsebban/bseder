"use client";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { COURSES, EVERYTHING, KINDS, sift, SORTS, type Course, type Filters, type Kind, type Recipe, type Sort } from "../lib/recipe";
import { DishGrid } from "./dish-card";

/** Fewer than this fit on a screen or two, so there is nothing to narrow down. */
const MANY = 8;

interface Props { title: string; recipes: readonly Recipe[]; filters: Filters; onFilters: (filters: Filters) => void; /** What to say when there are none before narrowing it down. */ empty: string; isSharing: boolean; onOpen: (id: string) => void; onStar: (recipe: Recipe) => void }
/** Dishes, with ways to narrow them down once there are a lot of them. */
export function DishList({ title, recipes, filters, onFilters, empty, isSharing, onOpen, onStar }: Props) {
  const { course, kind, sort } = filters, shown = sift(recipes, filters);
  // Ways that are in use stay in view, so it is clear why some are missing.
  const isMany = recipes.length > MANY || !!kind || sort !== EVERYTHING.sort;
  const ofKind = kind ? recipes.filter(r => r.kind === kind) : recipes;
  return (
    <section aria-labelledby="dishes-title" className="space-y-3 pt-1">
      <div className="flex items-center justify-between gap-3">
        <h2 id="dishes-title" className="text-base font-bold text-text">{title}</h2>
        <Select aria-label="Dish category" value={course ?? ""} onChange={e => onFilters({ ...filters, course: (e.target.value || null) as Course | null })}>
          <option value="">All categories ({ofKind.length})</option>
          {COURSES.map(c => <option key={c} value={c}>{c} ({ofKind.filter(r => r.course === c).length})</option>)}
        </Select>
      </div>
      {isMany && <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Meat, dairy or pareve" className="flex gap-1.5">{(Object.keys(KINDS) as Kind[]).map(k => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => onFilters({ ...filters, kind: k === kind ? null : k })}
            className={cn("min-h-11 rounded-full border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", k === kind ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text")}>{KINDS[k]}</button>
        ))}</div>
        <Select aria-label="Sort by" className="text-sm" value={sort} onChange={e => onFilters({ ...filters, sort: e.target.value as Sort })}>
          {(Object.keys(SORTS) as Sort[]).map(s => <option key={s} value={s}>{SORTS[s]}</option>)}
        </Select>
      </div>}
      {shown.length > 0 ? <DishGrid recipes={shown} isSharing={isSharing} onOpen={onOpen} onStar={onStar} />
        : <div className="space-y-3 py-6 text-center text-base text-text-muted"><p>{!recipes.length ? empty : course && !kind ? "No recipes in this category yet." : "No dishes like that yet."}</p>
          {(course || kind) && recipes.length > 0 && <Button size="sm" variant="secondary" onClick={() => onFilters({ ...EVERYTHING, sort })}>Show all of them</Button>}</div>}
    </section>
  );
}
