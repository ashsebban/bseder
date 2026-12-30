"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { KINDS, sift, type Kind } from "../lib/recipe";
import { sectionsOf } from "../lib/sections";
import type { Dishes } from "./dish-card";
import { KindPicker, MANY } from "./dish-list";
import { DishRow, type RowSpots } from "./dish-row";
import { SearchButton } from "./search-page";

const QUICK = 30;

/** Their kitchen: the cookbooks on their shelf, then a row for each section with something in it. */
export function KitchenHome({ recipes, kind, spots, shelf, onKind, onSearch, onSection, ...rest }: Dishes & { kind: Kind | null; spots: RowSpots; shelf: ReactNode; onKind: (kind: Kind | null) => void; onSearch: () => void; onSection: (id: string) => void }) {
  const shown = sift(recipes, { course: null, kind, sort: "newest" }), quick = shown.filter(r => r.minutes && r.minutes <= QUICK);
  return <>
    <SearchButton onClick={onSearch} />
    {shelf}
    <KindPicker kind={kind} onKind={onKind} />
    {/* The same dishes again, so only when there are enough to make it a shortcut. */}
    {recipes.length > MANY && quick.length > 2 && <DishRow name={`Ready in ${QUICK} minutes`} recipes={quick} spots={spots} {...rest} />}
    {sectionsOf(shown).map(s => <DishRow key={s.id} name={s.name} recipes={s.dishes} spots={spots} onAll={() => onSection(s.id)} {...rest} />)}
    {!shown.length && kind && <div className="space-y-3 py-6 text-center text-base text-text-muted"><p>No {KINDS[kind].toLowerCase()} dishes yet.</p><Button size="sm" variant="secondary" onClick={() => onKind(null)}>Show all of them</Button></div>}
  </>;
}
