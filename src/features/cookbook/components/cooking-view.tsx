"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ListChecks, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { TickList } from "@/components/ui/tick-list";
import { keyOf, readCooking, type Cooking } from "../lib/cooking";
import { amountText, readIngredient, usedIn } from "../lib/ingredient";
import { scaled, type Recipe } from "../lib/recipe";
import { useScreenOn } from "../lib/screen-on";
import { IngredientText, ingredientRow, noteBox } from "./recipe-page";
import { Servings, writtenFor } from "./servings";

/** "1½ cups flour", the way the recipe shows it. */
const printed = (text: string) => { const read = readIngredient(text); return [amountText(read), read.item].filter(Boolean).join(" "); };
interface Props { recipe: Recipe; storageScope: string; times: number; /** They picked it just now, so it isn't put back to last time's. */ isPicked: boolean; onTimes: (times: number) => void; onClose: () => void }
/** For the counter: first everything it needs, then one step at a time in big letters. */
export function CookingView({ recipe, storageScope, times, isPicked, onTimes, onClose }: Props) {
  const key = keyOf(storageScope, recipe.id), print = JSON.stringify([recipe.ingredients, recipe.steps]);
  const [saved] = useState<Cooking | null>(() => { try { return readCooking(localStorage.getItem(key), print, Date.now()); } catch { return null; } });
  const [out, setOut] = useState<ReadonlySet<number>>(new Set(saved?.out));
  const [step, setStep] = useState(saved?.step ?? 0), [isStep, setIsStep] = useState(saved?.isStep ?? false);
  const isScreenOn = useScreenOn(), heading = useRef<HTMLHeadingElement>(null), page = useRef<HTMLDivElement>(null);
  const r = scaled(recipe, times), last = r.steps.length - 1, uses = usedIn(r.steps[step]!, r.ingredients);
  // Amounts go back to what they were cooking, once.
  const start = useRef(() => { if (saved && !isPicked) onTimes(saved.times); });
  useEffect(() => { start.current(); }, []);
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify({ times, out: [...out], step, isStep, recipe: print, at: Date.now() } satisfies Cooking)); } catch { /* It still works, it just won't be kept. */ } }, [key, times, out, step, isStep, print]);
  useEffect(() => { page.current?.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }, [step, isStep]);
  // The page underneath stays put.
  useEffect(() => { const { style } = document.body, was = style.overflow; style.overflow = "hidden"; return () => { style.overflow = was; }; }, []);
  function finish() { try { localStorage.removeItem(key); } catch { /* Nothing was kept. */ } onClose(); }
  const toggle = (i: number) => setOut(now => { const next = new Set(now); if (!next.delete(i)) next.add(i); return next; });
  return (
    <div role="dialog" aria-modal="true" aria-label={`Cooking ${r.title}`} className="fixed inset-0 z-50 flex flex-col bg-canvas text-text">
      <header className="border-b border-line bg-surface px-4 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-14 w-full max-w-2xl items-center gap-2">
          <button type="button" aria-label="Stop cooking" onClick={onClose} className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-6 w-6" aria-hidden="true" /></button>
          <p className="min-w-0 flex-1 truncate font-serif text-lg font-semibold">{r.title}</p>
          {isScreenOn && <p className="flex shrink-0 items-center gap-1 text-sm text-text-muted"><Sun className="h-4 w-4" aria-hidden="true" />Screen on</p>}
        </div>
      </header>
      <div ref={page} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
        <div className="mx-auto w-full max-w-2xl space-y-5">
          {!isStep ? <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl font-semibold focus:outline-none">Get everything out</h2>
              <Servings recipe={recipe} times={times} onTimes={onTimes} />
            </div>
            <TickList items={r.ingredients.map((text, i) => ({ id: String(i), text: printed(text), done: out.has(i) }))} onToggle={id => toggle(Number(id))} />
            {r.note && <p className={`${noteBox} whitespace-pre-line break-words`}>{r.note}</p>}
            {isScreenOn === false && <p className="text-sm text-text-muted">This phone may turn its screen off while you cook. Tap it now and then.</p>}
          </> : <>
            <div className="space-y-2">
              <h2 ref={heading} tabIndex={-1} className="text-base font-semibold text-text-muted focus:outline-none">Step {step + 1} of {r.steps.length}</h2>
              <ProgressBar percent={((step + 1) / r.steps.length) * 100} />
            </div>
            <p className="break-words text-2xl leading-relaxed">{r.steps[step]}</p>
            {uses.length > 0 && <section aria-label="Ingredients in this step" className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="text-sm font-semibold text-text-muted">For the whole recipe</h3>
              <ul className="mt-2 space-y-2">{uses.map((text, i) => <li key={i} className={`${ingredientRow} text-lg`}><IngredientText text={text} /></li>)}</ul>
            </section>}
            {times !== 1 && <p className="text-sm text-text-muted">{writtenFor(recipe)}</p>}
          </>}
        </div>
      </div>
      <footer className="border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto flex w-full max-w-2xl gap-2">
          {!isStep ? <Button className="min-h-14 flex-1 text-lg" onClick={() => setIsStep(true)}>{step ? `Back to step ${step + 1}` : "Start cooking"}</Button> : <>
            <Button variant="secondary" className="min-h-14 w-14 shrink-0 px-0" aria-label="Previous step" disabled={!step} onClick={() => setStep(step - 1)}><ChevronLeft className="h-6 w-6" aria-hidden="true" /></Button>
            <Button variant="secondary" className="min-h-14 w-14 shrink-0 px-0" aria-label="All ingredients" onClick={() => setIsStep(false)}><ListChecks className="h-6 w-6" aria-hidden="true" /></Button>
            <Button className="min-h-14 flex-1 text-lg" onClick={() => step === last ? finish() : setStep(step + 1)}>{step === last ? "All done" : "Next step"}</Button>
          </>}
        </div>
      </footer>
    </div>
  );
}
