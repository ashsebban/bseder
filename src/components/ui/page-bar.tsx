"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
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

interface PageHeaderProps { title: ReactNode; /** Where back goes, or what it does. Left out on a main page. */ back?: { label: string; href?: string; onClick?: () => void; className?: string }; className?: string; /** On the right: the one thing you'd need while scrolling. */ children?: ReactNode }
/** The bar most pages use: back if there is somewhere to go back to, the page's name, and one thing on the right. */
export function PageHeader({ title, back, className, children }: PageHeaderProps) {
  const look = cn("-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand print:hidden", back?.className);
  const arrow = <ChevronLeft className="h-6 w-6" aria-hidden="true" />;
  return (
    <PageBar className={cn("-mx-4 px-4 md:mx-0 md:px-0", className)}>
      <div className="flex min-h-14 items-center gap-1">
        {back && (back.href ? <Link href={back.href} aria-label={back.label} className={look}>{arrow}</Link> : <button type="button" onClick={back.onClick} aria-label={back.label} className={look}>{arrow}</button>)}
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight text-text md:text-2xl">{title}</h1>
        {children}
      </div>
    </PageBar>
  );
}
