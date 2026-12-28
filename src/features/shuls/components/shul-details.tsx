"use client";

import { CalendarPlus, Check, ExternalLink, Footprints, Map as MapIcon, Navigation, Phone, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconLinks } from "@/components/ui/icon-links";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { cn } from "@/lib/cn";
import { milesText } from "@/lib/distance";
import { dayLabel, driveText, nusachLabel, untilText } from "../lib/format";
import { isSelectableMinyan, pickMinyan, sortMinyanim } from "../lib/minyan-selection";
import { getPrayerLabel } from "../lib/prayer-detector";
import type { RouteInsight } from "../types/conditions";
import type { MinyanOccurrence, Prayer, ShulGroup } from "../types/minyan";

interface Props {
  group: ShulGroup;
  selectedKey: string | null;
  prayer: Prayer;
  timeFormat: "12h" | "24h";
  dateOffset: number;
  pending: boolean;
  isFavorite: boolean;
  addedKey: string | null;
  travelMode: "auto" | "walking" | "driving";
  route?: RouteInsight;
  onSelectMinyan: (minyan: MinyanOccurrence) => void;
  onClose: () => void;
  onAdd: (minyan: MinyanOccurrence) => void;
  onToggleFavorite: () => void;
  /** Left out when the map is already on the screen. */
  onViewMap?: () => void;
}
/** One shul, opened: from the list or from its pin on the map. */
export function ShulDetails({ group, selectedKey, prayer, timeFormat, dateOffset, pending, isFavorite, addedKey, travelMode, route, onSelectMinyan, onClose, onAdd, onToggleFavorite, onViewMap }: Props) {
  const times = sortMinyanim(group.occurrences.filter(o => o.prayer === prayer), dateOffset);
  const selected = pickMinyan(times, dateOffset, selectedKey);
  const added = !!selected && selected.key === addedKey;
  const canAdd = !!selected && isSelectableMinyan(selected, dateOffset) && !pending;
  const walk = travelMode === "walking" || (travelMode !== "driving" && group.distanceMiles < 0.25);
  const showDrive = route && !walk && selected && dateOffset === 0 && selected.minutesUntil >= 0 && selected.minutesUntil <= 90;
  const iconButton = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
  const mode = walk ? "&travelmode=walking" : travelMode === "driving" ? "&travelmode=driving" : "";
  return (
    <section data-shul={group.shulId} aria-label="Selected shul" onKeyDown={e => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }} className="space-y-3 bg-surface px-4 py-3">
      <div className="flex items-start">
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="break-words text-base font-bold leading-snug text-text">{group.shulName}</h2>
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-info">{[milesText(group.distanceMiles), showDrive && driveText(route)].filter(Boolean).join(" · ")}</p>
          <p className="mt-0.5 break-words text-sm text-text-muted">{group.address}</p>
          {(group.rabbi || nusachLabel(group.nusach)) && <p className="text-sm text-text-muted">{[nusachLabel(group.nusach), group.rabbi && `Rabbi ${group.rabbi}`].filter(Boolean).join(" · ")}</p>}
        </div>
        <button type="button" aria-label={isFavorite ? "Remove saved shul" : "Save shul"} aria-pressed={isFavorite} onClick={onToggleFavorite} className={iconButton}><Star className={cn("h-5 w-5", isFavorite && "fill-brand text-brand")} /></button>
        <button type="button" aria-label="Close shul details" onClick={onClose} className={cn(iconButton, "-mr-3")}><X className="h-5 w-5" /></button>
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold text-text">{getPrayerLabel(prayer)} · {dayLabel(dateOffset)}</p>
        {pending ? <p role="status" className="py-2 text-sm text-text-muted">Checking times…</p> : !times.length ? <p className="py-2 text-sm text-text-muted">No times listed</p> : (
          <div role="group" aria-label="Select minyan time" className="space-y-1.5">
            {times.map(o => {
              const on = o.key === selected?.key;
              return (
                <button key={o.key} type="button" aria-pressed={on} onClick={() => onSelectMinyan(o)} className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", on ? "border-brand bg-brand-soft text-text" : "border-line text-text", !isSelectableMinyan(o, dateOffset) && "text-text-muted")}>
                  <span aria-hidden="true" className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-brand" : "border-line-strong")}>{on && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}</span>
                  <span className="min-w-0 flex-1 text-base font-semibold tabular-nums">{formatClockTime(o.time, timeFormat)}{times.some(other => other !== o && other.time === o.time) && <span className="ml-2 text-xs font-medium">{nusachLabel(o.nusach)}</span>}</span>
                  <span className="text-xs text-text-muted">{o.key === addedKey ? "added" : untilText(o, dateOffset)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {selected && <Button className="w-full gap-2" disabled={!canAdd || added} onClick={() => onAdd(selected)}>{added ? <Check className="h-4 w-4" aria-hidden="true" /> : <CalendarPlus className="h-4 w-4" aria-hidden="true" />}{added ? "Added" : canAdd ? `Add ${formatClockTime(selected.time, timeFormat)}` : "Unavailable"}</Button>}
      <IconLinks links={[
        { label: "Directions", icon: walk ? Footprints : Navigation, href: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(group.address)}${mode}`, outside: true },
        { label: "Call", icon: Phone, href: group.phone && `tel:${group.phone.replace(/\D/g, "")}` },
        { label: "On the map", icon: MapIcon, onClick: onViewMap, className: "lg:hidden" },
        { label: "ShulGo", icon: ExternalLink, href: group.sourceUrl, outside: true },
      ]} />
      {group.sourceUrl && <p className="text-center text-xs text-text-muted">Confirm times with the shul.</p>}
    </section>
  );
}
