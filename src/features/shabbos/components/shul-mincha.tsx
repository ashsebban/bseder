"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import { dayText, startOfDay, toIsoDate } from "@/lib/date";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";
import { useShulSchedules } from "@/features/shuls/hooks/use-shul-schedules";
import { isSavedShul, shulIds } from "@/features/shuls/lib/consolidate-shuls";
import { loadFavorites } from "@/features/shuls/lib/favorites";
import type { ShulGroup } from "@/features/shuls/types/minyan";

interface Props { lat: number; lng: number; /** The day candles are first lit. */ eve: Date; /** The day it ends. */ last: Date; today: Date; timeFormat: CalendarTimeFormat }

function useMincha({ lat, lng, today }: Pick<Props, "lat" | "lng" | "today">, day: Date, enabled: boolean) {
  const dateKey = toIsoDate(day), dateOffset = Math.round((startOfDay(day).getTime() - today.getTime()) / 86_400_000);
  const { groups, loading, retry, failed } = useShulSchedules({ lat, lng, distance: 5, nusach: "all", dateOffset, dateKey, maarivWindow: "day", activePrayer: "mincha", enabled: enabled && dateOffset >= 0 });
  return { groups, loading, retry, failed, day, dateKey, isPast: dateOffset < 0 };
}

/** Mincha at the shuls they starred, going in to Shabbos and on the day itself. */
export function ShulMincha(props: Props) {
  const { eve, last, timeFormat } = props;
  const [saved] = useState(loadFavorites);
  const ids = useMemo(() => new Set(saved.map(f => f.id)), [saved]);
  const days = [useMincha(props, eve, saved.length > 0), useMincha(props, last, saved.length > 0)];
  if (!saved.length) return (
    <Link href="/shuls" className="flex min-h-12 items-center gap-3 border-t border-line/60 text-sm font-semibold text-brand">
      <Star className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="flex-1">Star your shul to see its Mincha here</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
  const found = new Map<string, ShulGroup>();
  for (const d of days) for (const g of d.groups) if (isSavedShul(g, ids) && !found.has(g.shulId)) found.set(g.shulId, g);
  const at = (d: typeof days[number], shul: ShulGroup) => [...new Set(d.groups.filter(g => g.shulId === shul.shulId).flatMap(g => g.occurrences).filter(o => o.prayer === "mincha").map(o => o.time))].sort();
  const shown = [...found.values()].filter(shul => days.some(d => at(d, shul).length)).sort((a, b) => a.distanceMiles - b.distanceMiles);
  const missing = saved.filter(f => !shown.some(g => shulIds(g).includes(f.id)));
  const loading = days.some(d => d.loading), failed = days.some(d => d.failed);
  return (
    <section aria-labelledby="mincha-heading" className="border-t border-line/60 pt-3">
      <h3 id="mincha-heading" className="text-sm font-semibold text-text">Mincha at your shuls</h3>
      <ul className="divide-y divide-line/60">
        {shown.map(shul => (
          <li key={shul.shulId} className="py-2.5 text-sm">
            <p className="font-semibold text-text">{shul.shulName}</p>
            {days.filter(d => !d.isPast).map(d => (
              <p key={d.dateKey} className="flex gap-3 text-text-muted">
                <span className="w-20 shrink-0">{d.day.getDay() === 6 ? "Shabbos" : dayText(d.day, "weekday")}</span>
                <span className="min-w-0 font-semibold tabular-nums text-text">{at(d, shul).map(t => formatClockTime(t, timeFormat)).join(", ") || <span className="font-normal text-text-muted">Not listed</span>}</span>
              </p>
            ))}
          </li>
        ))}
      </ul>
      <div className="text-xs leading-relaxed text-text-muted" aria-live="polite">
        {loading ? <p>Finding times…</p> : failed ? <button type="button" onClick={() => days.forEach(d => d.retry())} className="min-h-11 text-left font-semibold text-brand">Some times didn’t load. Try again</button> : <>
          {missing.length > 0 && <p>No times listed for {missing.map(f => f.shulName).join(", ")}.</p>}
          {shown.length > 0 && <p>From {shown.some(g => g.sourceUrl) ? <a href="https://shulgo.com" target="_blank" rel="noreferrer" className="font-semibold text-brand">ShulGo</a> : "GoDaven"}. Check with the shul.</p>}
        </>}
      </div>
    </section>
  );
}
