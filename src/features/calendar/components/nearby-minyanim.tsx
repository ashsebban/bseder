"use client";

import { useState } from "react";
import { useShulLocation } from "@/features/shuls/hooks/use-shul-location";
import { readShulSearch, orderShuls } from "@/features/shuls/lib/search-settings";
import { isSavedShul } from "@/features/shuls/lib/consolidate-shuls";
import { getFavoriteIds } from "@/features/shuls/lib/favorites";
import { MapPin } from "lucide-react";
import { toIsoDate } from "@/lib/date";
import { useShulSchedules } from "@/features/shuls/hooks/use-shul-schedules";
import { isSelectableMinyan, sortMinyanim } from "@/features/shuls/lib/minyan-selection";
import type { Prayer } from "@/features/shuls/types/minyan";

export type SearchOrigin = { lat: number; lng: number; label: string };

export function NearbyMinyanim({ storageScope, prayer, date, origin: fallback, onPick }: {
  storageScope: string;
  prayer: Prayer;
  date: Date;
  origin?: SearchOrigin;
  onPick: (time: string, venue: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(5);
  const now = new Date();
  const dateKey = toIsoDate(date);
  // Compare civil days, including weeks that cross a DST boundary.
  const dateOffset = (Date.parse(dateKey) - Date.parse(toIsoDate(now))) / 86400000;
  const supported = dateOffset >= 0 && dateOffset <= 366;
  const overnight = dateOffset === 0 && now.getHours() < 6;
  const [search, setSearch] = useState<ReturnType<typeof readShulSearch>>();
  const [favorites, setFavorites] = useState(new Set<string>());
  const { location: origin, source, locating } = useShulLocation(open && supported, search?.manualLocation ?? null, fallback);
  const distance = search?.filters.distanceMi ?? 5;
  const { groups, loading, warning, retry } = useShulSchedules({
    lat: origin?.lat ?? null, lng: origin?.lng ?? null, distance, nusach: search?.filters.nusach ?? "all",
    dateOffset, dateKey, maarivWindow: dateOffset ? "day" : overnight ? "overnight" : "evening",
    activePrayer: prayer, enabled: open && supported && !!origin,
  });
  if (!supported) return null;
  const available = groups.map(group => ({
    ...group,
    occurrences: sortMinyanim(group.occurrences.filter(o =>
      o.prayer === prayer && isSelectableMinyan(o, dateOffset) &&
      !(overnight && prayer === "maariv" && o.minutesUntil > 360) &&
      (dateOffset > 0 || o.minutesUntil + now.getHours() * 60 + now.getMinutes() < 1440)
    ), dateOffset),
  })).filter(group => group.occurrences.length);
  const shuls = orderShuls(available, search?.device.shulsSort ?? "nearest")
    .sort((a,b) => Number(isSavedShul(b, favorites)) - Number(isSavedShul(a, favorites)));

  function toggle() {
    if (!open) {
      setSearch(readShulSearch(storageScope));
      setFavorites(getFavoriteIds());
      setLimit(5);
    }
    setOpen(!open);
  }

  return (
    <section className="rounded-xl border border-line px-3">
      <button type="button" aria-expanded={open} onClick={toggle}
        className="flex min-h-11 w-full items-center gap-2 text-sm font-semibold text-brand">
        <MapPin className="h-4 w-4" aria-hidden="true" />
        {open ? "Hide nearby minyanim" : "Find a nearby minyan"}
      </button>
      {open && <div className="pb-3 text-xs text-text-muted" aria-live="polite">
        {locating ? <p>Finding your location…</p> : !origin ? <p>Allow location access or choose a place in Shuls.</p> : <>
          <p>{source === "saved" ? "Using saved location" : source === "gps" ? "Near you" : "Selected in Shuls"} · {origin.label} · {distance} mi</p>
          {loading ? <p className="py-2">Looking for minyanim…</p> : <>
            {warning && <button type="button" onClick={retry} className="min-h-11 text-brand">{warning} · Retry</button>}
            {!warning && !shuls.length && <p className="py-2">No upcoming times found. You can still set a time below.</p>}
            {shuls.slice(0, limit).map(group => (
              <div key={group.shulId} className="mt-2 border-t border-line pt-2">
                <strong className="block text-sm text-text">{group.shulName}</strong>
                <p>{group.distanceMiles.toFixed(1)} mi · {group.address}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {group.occurrences.map(o => (
                    <button type="button" key={o.key} onClick={() => {
                      onPick(o.time, [o.shulName, o.address].filter(Boolean).join(" · "));
                      setOpen(false);
                    }} className="min-h-11 rounded-lg bg-brand/10 px-3 text-sm font-semibold text-brand">
                      {new Date(dateKey + "T" + o.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {shuls.length > limit && <button type="button" className="min-h-11 text-brand" onClick={() => setLimit(limit + 10)}>More shuls</button>}
            {!!shuls.length && <p>GoDaven · Confirm times with the shul before traveling.</p>}
          </>}
        </>}
      </div>}
    </section>
  );
}
