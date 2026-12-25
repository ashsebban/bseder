"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * The one thing that stays at the top of a page on a phone: where you are, and how to move.
 * The logo bar scrolls away above it, so the page also needs <AppNav pageBar />. Put this straight
 * inside the page's outermost element, because it lets go when its parent ends.
 */
export function PageBar({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    // One pixel of the bar is over the line once it's held at the top.
    const watch = new IntersectionObserver(([entry]) => setStuck(!!entry && entry.intersectionRatio < 1 && entry.boundingClientRect.top <= 0), { threshold: [0.5, 1], rootMargin: "-1px 0px 0px 0px" });
    watch.observe(bar);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={ref} data-page-bar className={cn("sticky top-0 z-[38] border-b md:static md:border-0 md:bg-transparent md:shadow-none", stuck ? "border-line bg-canvas shadow-soft" : "border-transparent", className)}>
      {children}
    </div>
  );
}
