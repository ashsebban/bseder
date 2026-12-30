"use client";

import { useEffect, useState } from "react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/cn";

interface TriColorProgressBarProps {
  /** Number of completed units */
  done: number;
  /** Number of missed units (shown red, only when ifUnfinished === "track-failure") */
  missed: number;
  /** Total applicable units in the period */
  total: number;
  className?: string;
}

export function TriColorProgressBar({ done, missed, total, className }: TriColorProgressBarProps) {
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 80);
    return () => clearTimeout(t);
  }, []);

  const share = (count: number) => (animated && total > 0 ? Math.min(100, (count / total) * 100) : 0);
  return <ProgressBar slow className={cn("h-2", className)} percent={share(done)} missed={share(missed)} />;
}
