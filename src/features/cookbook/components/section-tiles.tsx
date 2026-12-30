"use client";

import type { Picture } from "../lib/picture";
import { sectionsOf } from "../lib/sections";
import { Drawing } from "./dish-art";
import type { Dishes } from "./dish-card";

const PICTURES: Record<string, Picture> = { mains: "chicken", soups: "soup", dips: "dips", salads: "salad", sides: "kugel", challah: "challah", desserts: "cookies", breakfast: "eggs" };

/** The sections, big enough to aim at. */
export function SectionTiles({ recipes, onSection }: Pick<Dishes, "recipes"> & { onSection: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{sectionsOf(recipes).map(s => (
      <li key={s.id}><button type="button" onClick={() => onSection(s.id)} className="flex min-h-16 w-full items-center gap-2 overflow-hidden rounded-2xl border border-line bg-surface pr-2 text-left text-base font-semibold leading-tight text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        <Drawing picture={PICTURES[s.id] ?? "covered"} className="w-[4.25rem] shrink-0 self-stretch px-1 [&>img]:h-14" /><span className="min-w-0 break-words py-2">{s.name}</span>
      </button></li>
    ))}</ul>
  );
}
