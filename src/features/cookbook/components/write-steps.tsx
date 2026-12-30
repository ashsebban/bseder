"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { changeStep, dropStep } from "../lib/steps";
import { StepRow } from "./recipe-page";
import { Grow } from "./write-on";

/** The steps, always with an empty one at the end. Enter starts the next one, and a pasted list becomes a step for each line. */
export function WriteSteps({ steps, onChange }: { steps: string[]; onChange: (steps: string[]) => void }) {
  const boxes = useRef<(HTMLTextAreaElement | null)[]>([]);
  const goTo = useRef<number | null>(null);
  useEffect(() => {
    if (goTo.current === null) return;
    const box = boxes.current[goTo.current];
    goTo.current = null;
    box?.focus();
    box?.setSelectionRange(box.value.length, box.value.length);
  });
  function apply(next: { steps: string[]; at: number | null }) { goTo.current = next.at; onChange(next.steps); }
  function erase(e: KeyboardEvent, i: number) {
    if (e.key !== "Backspace" || steps[i] || steps.length < 2) return;
    e.preventDefault();
    apply(dropStep(steps, i));
  }
  return (
    <ol className="mt-3 space-y-4">
      {steps.map((step, i) => (
        <StepRow key={i} number={i + 1} isBlank={!step}>
          <Grow isLined={!step} label={`Step ${i + 1}`} inputRef={box => { boxes.current[i] = box; }} maxLength={8000} value={step} placeholder={i === 0 ? "What do you do first?" : "And then?"} onChange={text => apply(changeStep(steps, i, text))} onKeyDown={e => erase(e, i)} />
        </StepRow>
      ))}
    </ol>
  );
}
