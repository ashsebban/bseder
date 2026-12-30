"use client";

import { useId, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

// Places to write that look like the page and not like boxes: a dashed line where something goes, and a solid one while writing.
// Give each input `data-line`, so dark mode doesn't draw a box around it as well.
export const blank = "min-w-0 rounded-none border-0 border-b border-dashed border-line-strong bg-transparent p-0 text-text placeholder:text-text-muted focus:border-solid focus:border-brand focus:shadow-[0_1px_0_0_rgb(var(--color-brand))] focus:outline-none";
/** One line of writing, tall enough to tap, with the words sitting on the line. */
export const blankLine = cn(blank, "h-11 pb-1 pt-[15px] leading-6");

interface GrowProps { label: string; value: string; placeholder: string; maxLength: number; className?: string; isLined?: boolean; inputRef?: Ref<HTMLTextAreaElement>; onChange: (text: string) => void; onKeyDown?: (e: KeyboardEvent<HTMLTextAreaElement>) => void }
/** Grows with its words. The unseen copy underneath sets the height, so the page never jumps while someone types. */
export function Grow({ label, value, placeholder, maxLength, className, isLined, inputRef, onChange, onKeyDown }: GrowProps) {
  return (
    <span className={cn("grid", className)}>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words border-b">{(value || placeholder) + " "}</span>
      <textarea data-line ref={inputRef} aria-label={label} rows={1} maxLength={maxLength} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} onKeyDown={onKeyDown}
        className={cn(blank, "col-start-1 row-start-1 h-full w-full resize-none overflow-hidden break-words [font:inherit]", !isLined && "border-transparent")} />
    </span>
  );
}

/** A word in the page that opens the phone's own picker. */
export function PickWord({ label, value, shown, isEmpty, className, onPick, children }: { label: string; value: string; shown: string; isEmpty?: boolean; className?: string; onPick: (value: string) => void; children: ReactNode }) {
  const id = useId();
  return (
    <span className={cn("relative inline-flex min-h-11 items-end gap-0.5 border-b pb-1 border-dashed border-line-strong focus-within:border-solid focus-within:border-brand focus-within:shadow-[0_1px_0_0_rgb(var(--color-brand))]", isEmpty ? "text-text-muted" : "text-text", className)}>
      <span aria-hidden="true" className="min-w-0 truncate">{shown}</span>
      <ChevronDown aria-hidden="true" className="mb-1 h-4 w-4 shrink-0 text-brand" />
      <select id={id} aria-label={label} value={value} onChange={e => onPick(e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0">{children}</select>
    </span>
  );
}
