"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** Which ones to show. One row that slides sideways on a phone, so what you came for stays near the top. */
export function Chips<T extends string>({ label, value, options, onChange, before, after, wrap }: { label: string; value: T; options: { value: T; label: string; /** Quieter, after the label. */ count?: number; icon?: LucideIcon }[]; onChange: (value: T) => void; /** One at the start, such as what was picked before this. */ before?: ReactNode; /** One more button at the end, such as adding one. */ after?: ReactNode; /** On several lines, for a place with room to see them all. */ wrap?: boolean }) {
  const row = useRef<HTMLDivElement>(null);
  // The one they are on is never slid out of sight, such as after coming back to the page. Only the row moves, not the page.
  useEffect(() => {
    const box = row.current, on = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !on) return;
    const from = on.offsetLeft - box.offsetLeft - 16, to = from + on.offsetWidth + 32;
    if (from < box.scrollLeft) box.scrollLeft = from; else if (to > box.scrollLeft + box.clientWidth) box.scrollLeft = to - box.clientWidth;
  }, [value]);
  return (
    <div ref={row} role="group" aria-label={label} className={wrap ? "flex flex-wrap gap-2" : "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0"}>
      {before}
      {options.map(({ icon: Icon, ...o }) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand", value === o.value ? "border-brand bg-brand-soft text-text" : "border-line bg-surface text-text-muted")}>{Icon && <Icon className="-ms-0.5 me-1.5 h-4 w-4 text-info" aria-hidden="true" />}{o.label}{o.count !== undefined && <span className="ms-1.5 font-normal tabular-nums opacity-80">({o.count})</span>}</button>
      ))}
      {after}
    </div>
  );
}
