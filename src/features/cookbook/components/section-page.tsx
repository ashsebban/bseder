"use client";

import { Button } from "@/components/ui/button";
import { Chips } from "@/components/ui/chips";
import { PageHeader } from "@/components/ui/page-bar";
import { sift, type Kind, type Sort } from "../lib/recipe";
import { sectionsOf } from "../lib/sections";
import { DishGrid, type Dishes } from "./dish-card";
import { KindPicker, SortPicker } from "./dish-list";
import { DishRow, type RowSpots } from "./dish-row";

/** Rows only help when there is something to slide past. */
const FEW = 6;

/** One section, such as Mains: its groups in rows, and each group by itself. `recipes` is everything, so another kind can still be picked. */
export function SectionPage({ id, name, group, kind, sort, recipes, spots, onGroup, onKind, onSort, onBack, ...rest }: Dishes & { id: string; name: string; group: string | null; kind: Kind | null; sort: Sort; spots: RowSpots; onGroup: (group: string | null) => void; onKind: (kind: Kind | null) => void; onSort: (sort: Sort) => void; onBack: () => void }) {
  const found = sectionsOf(sift(recipes, { course: null, kind, sort })).find(s => s.id === id), groups = found?.groups ?? [];
  // A group can be empty for the kind they just picked. Then it is as if none was.
  const picked = groups.find(g => g.name === group), hasRows = !picked && groups.length > 1 && found!.dishes.length > FEW;
  return (
    <section aria-label={name} className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title={name} back={{ label: "Back to the cookbook", onClick: onBack }}><SortPicker sort={sort} onSort={onSort} /></PageHeader>
      <KindPicker kind={kind} onKind={onKind} />
      {groups.length > 1 && <Chips label={`Kinds of ${name.toLowerCase()}`} value={picked?.name ?? ""} options={[{ value: "", label: "Everything" }, ...groups.map(g => ({ value: g.name, label: g.name, count: g.dishes.length }))]} onChange={g => onGroup(g || null)} />}
      {hasRows ? groups.map(g => <DishRow key={g.name} name={g.name} recipes={g.dishes} spots={spots} onAll={() => onGroup(g.name)} {...rest} />)
        : found ? <DishGrid recipes={picked?.dishes ?? found.dishes} {...rest} />
        : <div className="space-y-3 py-6 text-center text-base text-text-muted"><p>Nothing like that here yet.</p>{kind && <Button size="sm" variant="secondary" onClick={() => onKind(null)}>Show all of them</Button>}</div>}
    </section>
  );
}
