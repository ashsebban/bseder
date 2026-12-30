"use client";

import { useRef, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SwipeAction { label: string; icon: LucideIcon; onClick?: () => void; href?: string; isDanger?: boolean }
/** Only one row is open at a time. */
let closeLast: (() => void) | null = null;

/** A row that slides to the left to show what can be done with it. It is the phone's own sideways scrolling, so it feels like it.
 *  A shortcut only: whatever is here must also be on the page the row opens, for a mouse, a keyboard or a screen reader. */
export function Swipe({ actions, children }: { actions: readonly SwipeAction[]; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [isOpen, setOpen] = useState(false);
  const close = useRef(() => box.current?.scrollTo({ left: 0, behavior: "smooth" })).current;
  function onScroll() {
    const now = (box.current?.scrollLeft ?? 0) > 24;
    if (now === isOpen) return;
    setOpen(now);
    if (now) { if (closeLast !== close) closeLast?.(); closeLast = close; } else if (closeLast === close) closeLast = null;
  }
  return (
    // As wide as the card, so it slides away under the card's own edge.
    <div ref={box} onScroll={onScroll} className="no-scrollbar -mx-4 flex min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain">
      <div className="flex w-full shrink-0 snap-start px-4" onClickCapture={e => { if (isOpen) { e.preventDefault(); e.stopPropagation(); close(); } }}>{children}</div>
      <div inert={!isOpen} aria-hidden={!isOpen} className="flex shrink-0 snap-end">
        {actions.map(({ label, icon: Icon, onClick, href, isDanger }) => {
          const look = cn("flex w-[76px] flex-col items-center justify-center gap-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand active:opacity-70", isDanger ? "bg-destructive text-onDestructive" : "border-s border-line/50 bg-brand-soft text-text"), inside = <><Icon className="h-5 w-5" aria-hidden="true" />{label}</>;
          return href ? <a key={label} href={href} onClick={close} className={look}>{inside}</a> : <button key={label} type="button" onClick={() => { close(); onClick?.(); }} className={look}>{inside}</button>;
        })}
      </div>
    </div>
  );
}
