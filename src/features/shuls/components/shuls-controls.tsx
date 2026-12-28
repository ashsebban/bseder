"use client";

import { useState } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, CloudRain, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageBar } from "@/components/ui/page-bar";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { SegmentedTabs } from "@/components/ui/tabs";
import { SettingsChoice, SettingsToggle } from "@/features/settings/components/settings-fields";
import { dayLabel } from "../lib/format";
import { getPrayerLabel } from "../lib/prayer-detector";
import { DEFAULT_SHUL_FILTERS, type ShulFilters } from "../lib/search-settings";
import type { ShulConditionsResponse } from "../types/conditions";
import type { Prayer } from "../types/minyan";
import { PlaceButton } from "./place-button";

const PRAYERS: Prayer[] = ["shacharit", "mincha", "maariv"];
const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";

/** Stays at the top: which day, and which tefillah. */
export function ShulsBar({ dateOffset, onDate, prayer, onPrayer }: { dateOffset: number; onDate: (offset: number) => void; prayer: Prayer; onPrayer: (prayer: Prayer) => void }) {
  return (
    <PageBar className="-mx-4 px-4 pb-2 md:mx-0 md:p-0">
      <div className="md:flex md:items-center md:justify-between md:gap-4">
        <div className="flex min-h-12 items-center justify-between gap-3 md:gap-6">
          <h1 className="text-xl font-bold tracking-tight text-text md:text-2xl">Shuls</h1>
          <div className="-mr-3 flex items-center">
            <button type="button" aria-label="Previous day" onClick={() => onDate(dateOffset - 1)} className={iconButton}><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label={`${dayLabel(dateOffset)}, reset to today`} onClick={() => onDate(0)} className="min-h-11 whitespace-nowrap rounded-lg px-1 text-sm font-semibold text-text">{dayLabel(dateOffset)}</button>
            <button type="button" aria-label="Next day" onClick={() => onDate(dateOffset + 1)} className={iconButton}><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
        <SegmentedTabs size="sm" className="w-full md:w-auto [&>button]:flex-1" value={prayer} onValueChange={onPrayer} options={PRAYERS.map(value => ({ value, label: getPrayerLabel(value) }))} />
      </div>
    </PageBar>
  );
}

interface ToolsProps {
  place: string;
  onPlace: () => void;
  view: "map" | "list";
  onView: (view: "map" | "list") => void;
  search: string;
  onSearch: (text: string) => void;
  filters: ShulFilters;
  onFilters: (change: Partial<ShulFilters>) => void;
}
/** Where, what to look for, and how to show it. */
export function ShulsTools({ place, onPlace, view, onView, search, onSearch, filters, onFilters }: ToolsProps) {
  const [open, setOpen] = useState(false);
  const { distanceMi, nusach, showShulsWithoutTimes } = DEFAULT_SHUL_FILTERS;
  const changed = filters.distanceMi !== distanceMi || filters.nusach !== nusach || filters.showShulsWithoutTimes !== showShulsWithoutTimes;
  return (
    <div className="space-y-2 lg:flex lg:items-center lg:gap-3 lg:space-y-0">
      <div className="flex items-center justify-between gap-3">
        <PlaceButton label={place} onClick={onPlace} />
        <SegmentedTabs size="sm" className="shrink-0 flex-nowrap lg:hidden" value={view} onValueChange={onView} options={[{ value: "map", label: "Map" }, { value: "list", label: "List" }]} />
      </div>
      <div className="flex flex-1 items-center gap-2">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-surface pl-3 focus-within:ring-2 focus-within:ring-brand">
          <Search className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <input aria-label="Search shuls" placeholder="Find a shul" value={search} onChange={e => onSearch(e.target.value)} className="min-h-11 w-full min-w-0 bg-transparent text-base text-text outline-none placeholder:text-text-muted md:text-sm" />
          {search && <button type="button" aria-label="Clear search" onClick={() => onSearch("")} className="flex h-11 w-11 shrink-0 items-center justify-center text-text-muted"><X className="h-4 w-4" /></button>}
        </label>
        <button type="button" aria-label={changed ? "Filters, changed" : "Filters"} aria-haspopup="dialog" onClick={() => setOpen(true)} className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />{changed && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-info" aria-hidden="true" />}
        </button>
      </div>
      <ResponsiveDialog open={open} onClose={() => setOpen(false)} title="Filters" footer={<div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" disabled={!changed} onClick={() => onFilters({ distanceMi, nusach, showShulsWithoutTimes })}>Reset</Button><Button onClick={() => setOpen(false)}>Done</Button>
      </div>}>
        <div className="divide-y divide-line/60">
          <SettingsChoice label="How far" value={String(filters.distanceMi)} onChange={v => onFilters({ distanceMi: Number(v) as ShulFilters["distanceMi"] })} options={[{ value: "0.5", label: "½ mile" }, { value: "1", label: "1 mile" }, { value: "2", label: "2 miles" }, { value: "5", label: "5 miles" }]} />
          <SettingsChoice label="Nusach" value={filters.nusach} onChange={v => onFilters({ nusach: v as ShulFilters["nusach"] })} options={[{ value: "all", label: "Any nusach" }, { value: "ashkenaz", label: "Ashkenaz" }, { value: "sfard", label: "Sfard" }]} />
          <SettingsToggle label="Shuls without listed times" value={filters.showShulsWithoutTimes} onChange={v => onFilters({ showShulsWithoutTimes: v })} />
        </div>
      </ResponsiveDialog>
    </div>
  );
}

/** Only what's worth knowing right now. Most of the time there is nothing here on a phone. */
export function ShulsStatus({ davened, conditions, nudge, onNudge }: { davened: boolean; conditions: ShulConditionsResponse | null; nudge: string | null; onNudge: () => void }) {
  const alert = conditions?.weather?.tone === "alert" ? conditions.weather : null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-text-muted empty:hidden">
      {davened && <span className="flex items-center gap-1 text-success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />Already davened</span>}
      {alert && <span title={alert.detail} className="flex items-center gap-1 text-warning"><CloudRain className="h-3.5 w-3.5" aria-hidden="true" />{alert.label}</span>}
      {nudge && <button type="button" onClick={onNudge} className="hidden min-h-8 text-left hover:text-brand lg:block">{nudge}</button>}
      {conditions?.currentWeather && <span className="hidden lg:inline">{conditions.currentWeather.label}</span>}
    </div>
  );
}
