"use client";

import type { ReactNode } from "react";
import type { Cookbook } from "../lib/books";
import { EVERYTHING, type By } from "../lib/find";
import { sectionsOf } from "../lib/sections";
import type { Dishes } from "./dish-card";
import { DishRow, type RowSpots } from "./dish-row";
import { SearchButton } from "./finder";
import { FilterButton, Narrow } from "./narrow";

const QUICK = 30, MANY = 8;

/** The top of My kitchen and of Browse: ways to find something, then a row for each section with something in it. */
export function KitchenHome({ recipes, spots, from, hasOwn, children, onSearch, onNarrow, ...rest }: Dishes & { spots: RowSpots; from: readonly Cookbook[]; hasOwn: boolean; /** Between the two: the shelf, or what to do when there is nothing yet. */ children?: ReactNode; onSearch: () => void; onNarrow: (change: Partial<By>) => void }) {
  const quick = recipes.filter(r => r.minutes && r.minutes <= QUICK);
  return <>
    <div className="flex gap-2"><SearchButton onClick={onSearch} />{recipes.length > MANY && <FilterButton recipes={recipes} books={from} hasOwn={hasOwn} by={EVERYTHING} onChange={onNarrow} />}</div>
    {recipes.length > 0 && <Narrow recipes={recipes} by={EVERYTHING} onChange={onNarrow} />}
    {children}
    {/* The same dishes again, so only when there are enough to make it a shortcut. */}
    {recipes.length > MANY && quick.length > 2 && <DishRow name={`Ready in ${QUICK} minutes`} recipes={quick} spots={spots} {...rest} />}
    {sectionsOf(recipes).map(s => <DishRow key={s.id} name={s.name} recipes={s.dishes} spots={spots} onAll={() => onNarrow({ section: s.id })} {...rest} />)}
  </>;
}
