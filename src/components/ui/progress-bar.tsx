import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Every progress bar. The theme decides how it looks (`bar` and `tip` in src/themes/menu.ts), so don't draw one by hand. */
export function ProgressBar({ percent, missed = 0, label, slow, className, children }: {
  /** How much is done, from 0 to 100. */ percent: number;
  /** How much was missed, in the same bar. */ missed?: number;
  /** What it measures, for people who can't see it. Leave out when the words beside it already say so. */ label?: string;
  slow?: boolean; className?: string; /** Marks on the bar. */ children?: ReactNode;
}) {
  const done = Math.max(0, Math.min(100, percent)), motion = cn("motion-safe:transition-[width] ease-out", slow ? "duration-700" : "duration-300");
  return (
    <div className={cn("theme-bar relative flex h-1.5 w-full rounded-full bg-track", className)}
      {...(label && { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(done) })}>
      <div className={cn("theme-bar-fill h-full rounded-full bg-progress", missed > 0 && "rounded-r-none", done === 0 && "theme-bar-empty", motion)} style={{ width: `${done}%` }} />
      {missed > 0 && <div className={cn("h-full bg-penalty", done === 0 && "rounded-l-full", done + missed >= 100 && "rounded-r-full", motion)} style={{ width: `${Math.min(100 - done, missed)}%` }} />}
      {children}
    </div>
  );
}
