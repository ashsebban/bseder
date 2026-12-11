import * as React from "react";
import { cn } from "@/lib/cn";

export interface TabOption<T extends string> {
  label: string;
  value: T;
}

interface TabsProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: TabOption<T>[];
  className?: string;
  size?: "md" | "sm";
}

export function SegmentedTabs<T extends string>({
  value,
  onValueChange,
  options,
  className,
  size = "md",
}: TabsProps<T>) {
  return (
    <div className={cn("inline-flex max-w-full flex-wrap gap-0.5 rounded-2xl border border-line bg-surface-muted p-1 md:flex-nowrap md:rounded-full", className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onValueChange(option.value)}
            aria-pressed={active}
            className={cn(
              "min-h-11 touch-manipulation whitespace-nowrap rounded-xl font-semibold transition md:min-h-0 md:rounded-full",
              size === "sm" ? "px-3 py-2 text-[13px] md:px-4 md:text-[14px]" : "px-3 py-2 text-sm md:px-5 md:py-3 md:text-base",
              active
                ? "bg-white text-text shadow-soft"
                : "text-text-muted hover:text-text",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
