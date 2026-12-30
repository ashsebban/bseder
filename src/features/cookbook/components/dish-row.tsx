"use client";

import { useLayoutEffect, useRef } from "react";
import { ChevronRight } from "lucide-react";
import { DishCard, type Dishes } from "./dish-card";

/** How far each row was slid, by its name, so coming back from a dish finds it in the same place. */
export type RowSpots = Map<string, number>;
/** The rest are a tap away, under the name of the row. */
const MOST = 12;

/** A row of dishes that slides sideways, under a name that opens all of them. */
export function DishRow({ name, recipes, homes, spots, isSharing, onAll, onOpen, onStar }: Dishes & { name: string; spots: RowSpots; /** Left out when there is no page for them. */ onAll?: () => void }) {
  const row = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => { if (row.current) row.current.scrollLeft = spots.get(name) ?? 0; }, [name, spots]);
  return (
    <section aria-label={name}>
      <h2 className="text-base font-bold text-text">{onAll
        ? <button type="button" aria-label={`All ${name}, ${recipes.length}`} onClick={onAll} className="flex min-h-11 w-full items-center gap-1.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{name}<span className="font-normal tabular-nums text-text-muted">{recipes.length}</span><ChevronRight className="ml-auto h-5 w-5 shrink-0 text-brand" aria-hidden="true" /></button>
        : <span className="flex min-h-11 items-center">{name}</span>}</h2>
      <ul ref={row} onScroll={e => spots.set(name, e.currentTarget.scrollLeft)} className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto overflow-y-hidden px-4 pb-1 md:mx-0 md:px-0">
        {recipes.slice(0, MOST).map(r => <li key={r.id} className="w-40 shrink-0 snap-start"><DishCard recipe={r} home={homes?.get(r.id)} isSharing={isSharing} onOpen={() => onOpen(r.id)} onStar={() => onStar(r)} /></li>)}
      </ul>
    </section>
  );
}
