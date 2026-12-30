import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { amountText, readIngredient } from "../lib/ingredient";

// What a recipe looks like. Reading one and writing one both use these, so what you write is already the page.
export const titleText = "font-serif text-3xl font-semibold leading-tight text-text";
export const noteBox = "rounded-2xl bg-accent-soft p-4 text-base leading-relaxed text-text print:rounded-none print:bg-transparent print:p-0";
/** Amounts on the left, what it is on the right, the way a cookbook sets them. */
export const ingredientRow = "grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 text-base leading-6";

export function PartTitle({ children }: { children: ReactNode }) {
  return <h3 className="font-serif text-xl font-semibold text-text">{children}</h3>;
}
export function IngredientText({ text }: { text: string }) {
  const read = readIngredient(text);
  return <><span className="break-words font-semibold tabular-nums">{amountText(read)}</span>{" "}<span className="min-w-0 break-words">{read.item}</span></>;
}
export function StepRow({ number, isBlank, children }: { number: number; isBlank?: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3 text-base leading-relaxed text-text print:break-inside-avoid">
      <span aria-hidden="true" className={cn("w-7 shrink-0 font-serif text-2xl font-semibold leading-7 tabular-nums", isBlank ? "text-text-muted" : "text-info")}>{number}</span>
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </li>
  );
}
