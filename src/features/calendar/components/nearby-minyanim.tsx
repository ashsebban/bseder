"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { toIsoDate } from "@/lib/date";
import { useShulSchedules } from "@/features/shuls/hooks/use-shul-schedules";
import { isSelectableMinyan, sortMinyanim } from "@/features/shuls/lib/minyan-selection";
import type { Prayer } from "@/features/shuls/types/minyan";

export type SearchOrigin = { lat: number; lng: number; label: string };

export function NearbyMinyanim({ prayer, date, origin, onPick }: {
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
  const { groups, loading, warning, retry } = useShulSchedules({
    lat: origin?.lat ?? null, lng: origin?.lng ?? null, distance: 5, nusach: "all",
    dateOffset, dateKey, maarivWindow: dateOffset ? "day" : overnight ? "overnight" : "evening",
    activePrayer: prayer, enabled: open && supported && !!origin,
  });
  if (!supported) return null;
  const times = sortMinyanim(groups.flatMap(group => group.occurrences).filter(o =>
    o.prayer === prayer && isSelectableMinyan(o, dateOffset) &&
    !(overnight && prayer === "maariv" && o.minutesUntil > 360) &&
    (dateOffset > 0 || o.minutesUntil + now.getHours() * 60 + now.getMinutes() < 1440)
  ), dateOffset);

  return (
    <section className="rounded-xl border border-line px-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 text-sm font-semibold text-brand">
        <MapPin className="h-4 w-4" aria-hidden="true" />
        {open ? "Hide nearby minyanim" : "Find a nearby minyan"}
      </button>
      {open && <div className="pb-3 text-xs text-text-muted" aria-live="polite">
        {!origin ? <p>Set your calendar location in Settings to find nearby times.</p> : <>
          <p>Within 5 miles of {origin.label} · GoDaven</p>
          {loading ? <p className="py-2">Looking for minyanim…</p> : <>
            {warning && <button type="button" onClick={retry} className="min-h-11 text-brand">{warning} · Retry</button>}
            {!warning && !times.length && <p className="py-2">No upcoming times found. You can still set a time below.</p>}
            {times.slice(0, limit).map(o => (
              <button type="button" key={o.key} onClick={() => {
                onPick(o.time, [o.shulName, o.address].filter(Boolean).join(" · "));
                setOpen(false);
              }} className="mt-1 flex min-h-11 w-full items-center gap-3 border-t border-line py-2 text-left">
                <span className="shrink-0 font-bold text-brand">{new Date(dateKey + "T" + o.time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                <span className="min-w-0"><strong className="block text-text">{o.shulName}</strong>{o.distanceMiles.toFixed(1)} mi · {o.address}</span>
              </button>
            ))}
            {times.length > limit && <button type="button" className="min-h-11 text-brand" onClick={() => setLimit(limit + 10)}>More times</button>}
            {!!times.length && <p>Confirm times with the shul before traveling.</p>}
          </>}
        </>}
      </div>}
    </section>
  );
}
