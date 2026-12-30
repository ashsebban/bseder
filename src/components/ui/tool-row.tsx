"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** The row of small buttons at the top of a page: each opens one part of it, so the page stays short. */
export function ToolRow({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  return <div role={label ? "group" : undefined} aria-label={label} className={cn("flex gap-0.5 px-1", className)}>{children}</div>;
}

interface ToolButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { label: string; icon?: LucideIcon; /** There is something to see. */ dot?: boolean; /** What it is called out loud, when that says more than the label. */ name?: string }
/** aria-pressed for the part that is showing now, aria-haspopup for one that opens over the page. */
export function ToolButton({ label, icon: Icon, dot, name, children, ...button }: ToolButtonProps) {
  return (
    <button type="button" aria-label={name ?? label} {...button} className="flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-semibold text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:text-xs aria-pressed:bg-brand aria-pressed:text-onBrand">
      <span className={cn("relative", button["aria-pressed"] ? "text-onBrand" : "text-brand")}>
        {Icon ? <Icon className="h-5 w-5" aria-hidden="true" /> : children}
        {dot && <span className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full bg-info" aria-hidden="true" />}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
