"use client";

import { Moon, RotateCcw, Sun, Sunrise } from "lucide-react";
import { cn } from "@/lib/cn";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import type { Prayer } from "@/features/shuls/types/minyan";
import { getPrayerLabel } from "@/features/shuls/lib/prayer-detector";

const PRAYER_ICONS: Record<Prayer, typeof Moon> = {
  shacharit: Sunrise,
  mincha: Sun,
  maariv: Moon,
};

const NUSACH_LABELS: Record<ShulFilters["nusach"], string> = {
  all: "All",
  ashkenaz: "Ashkenaz",
  sfard: "Sfard",
};

export interface ShulFilters {
  prayer: Prayer;
  nusach: "all" | "ashkenaz" | "sfard";
  distanceMi: 0.5 | 1 | 2 | 5;
  showShulsWithoutTimes: boolean;
}

interface FilterPopoverProps {
  open: boolean;
  filters: ShulFilters;
  onChange: (next: ShulFilters) => void;
  onClose: () => void;
  onResetSmartDefaults: () => void;
}

export function FilterPopover({
  open,
  filters,
  onChange,
  onClose,
  onResetSmartDefaults,
}: FilterPopoverProps) {
  if (!open) return null;

  const update = <K extends keyof ShulFilters>(key: K, value: ShulFilters[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <ResponsiveDialog open={open} onClose={onClose} title="Filters" footer={<button type="button" onClick={onClose} className="min-h-12 w-full rounded-lg bg-brand px-4 text-base font-semibold text-white">Done</button>}>
        <div className="mb-4">
          <p className="mb-1.5 text-xs font-semibold text-text-muted">Prayer</p>
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-0.5">
            {(["shacharit", "mincha", "maariv"] as Prayer[]).map((prayer) => {
              const Icon = PRAYER_ICONS[prayer];
              return (
                <button
                  key={prayer}
                  type="button"
                  aria-pressed={filters.prayer === prayer}
                  onClick={() => update("prayer", prayer)}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-1 min-h-11 min-w-0 rounded-lg px-1 py-2 text-sm font-semibold transition",
                    filters.prayer === prayer ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {getPrayerLabel(prayer)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-1.5 text-xs font-semibold text-text-muted">Nusach</p>
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-0.5">
            {(["all", "ashkenaz", "sfard"] as const).map((nusach) => (
              <button
                key={nusach}
                type="button"
                aria-pressed={filters.nusach === nusach}
                onClick={() => update("nusach", nusach)}
                className={cn(
                  "flex-1 min-h-11 min-w-0 rounded-lg px-1 py-2 text-sm font-semibold capitalize transition",
                  filters.nusach === nusach ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
                )}
              >
                {NUSACH_LABELS[nusach]}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <p className="mb-1.5 text-xs font-semibold text-text-muted">Distance</p>
          <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-0.5">
            {([0.5, 1, 2, 5] as const).map((distance) => (
              <button
                key={distance}
                type="button"
                aria-pressed={filters.distanceMi === distance}
                onClick={() => update("distanceMi", distance)}
                className={cn(
                  "flex-1 min-h-11 min-w-0 rounded-lg px-1 py-2 text-sm font-semibold transition",
                  filters.distanceMi === distance ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700",
                )}
              >
                {distance} mi
              </button>
            ))}
          </div>
        </div>

        <label className="mb-4 flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 min-h-11">
          <span className="text-[12px] font-medium text-slate-700">Show shuls without times</span>
          <input
            type="checkbox"
            checked={filters.showShulsWithoutTimes}
            onChange={(event) => update("showShulsWithoutTimes", event.target.checked)}
            className="h-4 w-4 accent-brand"
          />
        </label>

        <button
          type="button"
          onClick={onResetSmartDefaults}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 min-h-11 px-3 py-2 text-sm font-semibold text-slate-500 transition hover:border-brand/30 hover:text-brand"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset to smart defaults
        </button>
    </ResponsiveDialog>
  );
}
