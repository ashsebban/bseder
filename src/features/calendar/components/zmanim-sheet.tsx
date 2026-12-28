"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { formatRelativeZmanTime } from "../lib/next-zman";
import { formatZmanTime, getZmanDisplayTimes, zmanDisplayLabel, type DayZmanim } from "../lib/zmanim";

/** All of a day's times. `selected` is the one that was tapped on the timeline. */
export function ZmanimSheet({ zmanim, date, isToday, timeFormat, locationLabel, selected, onClose }: { zmanim: DayZmanim; date: Date; isToday: boolean; timeFormat: CalendarTimeFormat; locationLabel?: string | null; selected?: string; onClose: () => void }) {
  const [now] = useState(() => new Date());
  const times = getZmanDisplayTimes(zmanim);
  const next = isToday ? times.filter(t => t.time && t.time > now).sort((a, b) => a.time!.getTime() - b.time!.getTime())[0] : undefined;
  const marked = selected ? times.find(t => t.label === zmanDisplayLabel(selected)) : next;
  return (
    <ResponsiveDialog open onClose={onClose} title="Zmanim" description={date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} bodyClassName="overflow-y-auto overscroll-contain">
      <Link href="/settings?tab=location" className="flex min-h-11 items-center gap-2 px-4 text-sm text-text-muted"><MapPin className="h-4 w-4" aria-hidden="true" /><span className="min-w-0 flex-1 truncate">{locationLabel ?? zmanim.tzid.replaceAll("_", " ")}</span><span className="font-semibold text-brand">Change</span></Link>
      <ul>
        {times.map((item, i) => (
          <li key={i} className={cn("flex min-h-11 items-center gap-3 border-t border-line/50 px-4 py-2", item === marked && "bg-info-soft")}>
            <span className="calendar-zman-color h-2.5 w-2.5 shrink-0 rounded-full" data-zman-color={item.color} style={{ backgroundColor: item.color }} />
            <span className="min-w-0 flex-1 text-sm font-medium">{item.label}{item === next && <span className="ml-2 text-xs font-semibold text-info">{formatRelativeZmanTime(item.time!, now)}</span>}</span>
            <span className="shrink-0 text-sm font-semibold tabular-nums">{formatZmanTime(item.time, zmanim.tzid, timeFormat)}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-text-muted">The timeline stripe and current morning deadline rules use GRA. MGA uses fixed 72-minute dawn and nightfall; other calculations exist. These are calculated times, so follow your local luach and minhag. The stripe marks the interval after each time, not a ruling on twilight.</p>
    </ResponsiveDialog>
  );
}
