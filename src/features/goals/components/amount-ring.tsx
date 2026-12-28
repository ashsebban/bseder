import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

const SIZE = 24, R = 10, ROUND = 2 * Math.PI * R;

/** The tick circle for a goal with a daily amount: one arc for each time, then a tick when the day is met. */
export function AmountRing({ done, target, className }: { done: number; target: number; className?: string }) {
  if (done >= target) return <span className={cn("flex h-5 w-5 items-center justify-center rounded-full bg-success text-onSuccess", className)}><Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /></span>;
  const parts = target <= 6 ? target : 1;
  const gap = parts > 1 ? 4 : 0;
  const arc = ROUND / parts - gap;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={cn("h-6 w-6 -rotate-90", className)} fill="none" strokeWidth="3" aria-hidden>
      {Array.from({ length: parts }, (_, i) => {
        const filled = parts > 1 ? (i < done ? arc : 0) : ROUND * (done / target);
        return <g key={i} strokeDashoffset={-(i * (arc + gap) + gap / 2)}>
          <circle cx="12" cy="12" r={R} className="stroke-line-strong" strokeDasharray={`${arc} ${ROUND}`} />
          {filled > 0 && <circle cx="12" cy="12" r={R} className="stroke-progress-ring" strokeDasharray={`${filled} ${ROUND}`} />}
        </g>;
      })}
    </svg>
  );
}
