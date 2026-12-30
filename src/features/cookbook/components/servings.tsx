"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { Recipe } from "../lib/recipe";

const BATCHES = [0.5, 1, 1.5, 2, 3, 4, 5], MOST = 100;
/** How many people it is made for. A recipe that doesn't say goes by batches. `times` is 1 for as it was written. */
export function Servings({ recipe: { serves }, times, onTimes }: { recipe: Pick<Recipe, "serves">; times: number; onTimes: (times: number) => void }) {
  const choices = serves ? Array.from({ length: MOST }, (_, i) => i + 1) : BATCHES, now = serves ? Math.round(serves * times) : times, at = choices.indexOf(now);
  const set = (n: number | undefined) => { if (n) onTimes(serves ? n / serves : n); };
  return (
    <div role="group" aria-label={serves ? "How many people" : "How much to make"} className="flex items-center gap-1.5 print:hidden">
      <Button size="sm" variant="secondary" className="min-w-11 px-0" aria-label="Make less" disabled={at <= 0} onClick={() => set(choices[at - 1])}><Minus className="h-4 w-4" aria-hidden="true" /></Button>
      <Select aria-label={serves ? "Serves" : "Batches"} className="tabular-nums" value={now} onChange={e => set(Number(e.target.value))}>
        {choices.map(n => <option key={n} value={n}>{serves ? `For ${n}` : n === 0.5 ? "Half" : n === 1 ? "1 batch" : `${n} batches`}</option>)}
      </Select>
      <Button size="sm" variant="secondary" className="min-w-11 px-0" aria-label="Make more" disabled={at === choices.length - 1} onClick={() => set(choices[at + 1])}><Plus className="h-4 w-4" aria-hidden="true" /></Button>
    </div>
  );
}
/** The steps are words someone wrote, so they keep the old amounts. */
export const writtenFor = ({ serves }: Pick<Recipe, "serves">) => `The steps were written ${serves ? `for ${serves}` : "for 1 batch"}. Check any amounts, pan sizes and times in them.`;
