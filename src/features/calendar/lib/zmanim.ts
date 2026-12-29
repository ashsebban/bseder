import { Zmanim } from "@hebcal/core";
import type { Location } from "@hebcal/core";
import { formatTimeInZone } from "@/features/calendar/lib/time-format";
import type { CalendarTimeFormat } from "@/features/settings/types/calendar-preferences";

export interface DayZmanim {
  periods: ZmanPeriod[];
  tzid: string;
  alternateTimes?: ZmanDisplayTime[];
}

export interface ZmanDisplayTime { label: string; time: Date; color?: string; }

export interface ZmanPeriod {
  name: string;
  color: string;
  startHour: number;   // fractional (e.g. 5.7 = 5:42am)
  endHour: number;
  boundaryTime: Date | null;  // the Date that starts this period
}

// ── Period color map ──────────────────────────────────────────────────────────
// The day in the theme's "know" color: it grows from dawn to chatzos and fades again until night.
const daylight = (strength: number) => `rgb(var(--color-progress-solid) / ${strength})`;
const NIGHT = "rgb(var(--color-line-strong) / .45)";
const PERIOD_COLORS: Record<string, string> = {
  "Night":                NIGHT,
  "Alot HaShachar":       daylight(0.2),
  "Misheyakir":           daylight(0.35),
  "Netz HaChama":         daylight(0.55),
  "Sof Zman Shema":       daylight(0.7),
  "Sof Zman Tefilla":     daylight(0.85),
  "Chatzot":              daylight(1),
  "Mincha Gedola":        daylight(0.85),
  "Mincha Ketana":        daylight(0.65),
  "Plag HaMincha":        daylight(0.45),
  "Shkiyah":              daylight(0.3),
  "Bein HaShmashot":      daylight(0.2),
  "Tzais HaKochavim":     NIGHT,
};

function safeCall(fn: () => Date): Date | null {
  try { const date = fn(); return Number.isFinite(date.getTime()) ? date : null; } catch { return null; }
}

function toFractionalHour(dt: Date | null, tzid: string): number | null {
  if (!dt) return null;
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "numeric",
      hour12: false,
      timeZone: tzid,
    }).formatToParts(dt);
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    // Intl hour12:false returns 24 for midnight — normalize to 0
    return (h === 24 ? 0 : h) + m / 60;
  } catch {
    return null;
  }
}

export function formatZmanTime(date: Date, tzid: string, timeFormat: CalendarTimeFormat): string {
  return formatTimeInZone(date, tzid, timeFormat);
}

export function computeDayZmanim(
  date: Date,
  location: Location,
  timeFormat: CalendarTimeFormat,
): DayZmanim | null {
  try {
    const tzid = location.getTzid();
    const z = new Zmanim(location, date, false);

    const alot     = safeCall(() => z.alotHaShachar());
    const mish     = safeCall(() => z.misheyakir());
    const netz     = safeCall(() => z.sunrise());
    const szShema  = safeCall(() => z.sofZmanShma());
    const szTfilla = safeCall(() => z.sofZmanTfilla());
    const chatzot  = safeCall(() => z.chatzot());
    const minGed   = safeCall(() => z.minchaGedola());
    const minKet   = safeCall(() => z.minchaKetana());
    const plag     = safeCall(() => z.plagHaMincha());
    const shkiya   = safeCall(() => z.sunset());
    // Bein HaShmashot: ~13.5 min after shkiyah (most common opinion)
    const beinHash = shkiya ? new Date(shkiya.getTime() + 13.5 * 60_000) : null;
    const tzeit    = safeCall(() => z.tzeit());

    // Ordered boundary list; frac=0 and frac=24 are sentinels
    const rawBoundaries: { frac: number | null; name: string; date: Date | null }[] = [
      { frac: 0,                                 name: "Night",             date: null },
      { frac: toFractionalHour(alot, tzid),      name: "Alot HaShachar",   date: alot },
      { frac: toFractionalHour(mish, tzid),      name: "Misheyakir",       date: mish },
      { frac: toFractionalHour(netz, tzid),      name: "Netz HaChama",     date: netz },
      { frac: toFractionalHour(szShema, tzid),   name: "Sof Zman Shema",   date: szShema },
      { frac: toFractionalHour(szTfilla, tzid),  name: "Sof Zman Tefilla", date: szTfilla },
      { frac: toFractionalHour(chatzot, tzid),   name: "Chatzot",          date: chatzot },
      { frac: toFractionalHour(minGed, tzid),    name: "Mincha Gedola",    date: minGed },
      { frac: toFractionalHour(minKet, tzid),    name: "Mincha Ketana",    date: minKet },
      { frac: toFractionalHour(plag, tzid),      name: "Plag HaMincha",    date: plag },
      { frac: toFractionalHour(shkiya, tzid),    name: "Shkiyah",          date: shkiya },
      { frac: toFractionalHour(beinHash, tzid),  name: "Bein HaShmashot",  date: beinHash },
      { frac: toFractionalHour(tzeit, tzid),     name: "Tzais HaKochavim", date: tzeit },
      { frac: 24,                                name: "END",               date: null },
    ];

    // Filter out null fracs (failed computations), keep sentinels, sort ascending
    const boundaries = rawBoundaries
      .filter((b): b is { frac: number; name: string; date: Date | null } => b.frac !== null)
      .sort((a, b) => a.frac - b.frac);

    // Build periods from consecutive boundary pairs
    const periods: ZmanPeriod[] = [];
    for (let i = 0; i < boundaries.length - 1; i++) {
      const curr = boundaries[i];
      const next = boundaries[i + 1];
      if (curr.name === "END") break;
      periods.push({
        name: curr.name,
        color: PERIOD_COLORS[curr.name] ?? NIGHT,
        startHour: curr.frac,
        endHour: next.frac,
        boundaryTime: curr.date,
      });
    }

    const alternateTimes: ZmanDisplayTime[] = [];
    const addAlternate = (label: string, time: Date | null, color: string) => {
      if (time) alternateTimes.push({ label, time, color });
    };
    addAlternate("Sof Zman Shema · MGA (72 min)", safeCall(() => z.sofZmanShmaMGA()), PERIOD_COLORS["Sof Zman Shema"]);
    addAlternate("Sof Zman Tefilla · MGA (72 min)", safeCall(() => z.sofZmanTfillaMGA()), PERIOD_COLORS["Sof Zman Tefilla"]);
    addAlternate("Tzeis · 72 min after sunset", shkiya ? new Date(shkiya.getTime() + 72 * 60_000) : null, PERIOD_COLORS["Tzais HaKochavim"]);
    return { periods, tzid, alternateTimes };
  } catch {
    return null;
  }
}

/** UI labels only; preserve stable internal goal-window names. */
export function zmanDisplayLabel(name: string): string {
  if (name === "Sof Zman Shema" || name === "Sof Zman Tefilla") return name + " · GRA";
  if (name === "Tzais HaKochavim") return "Tzeis Hakochavim · 8.5°";
  if (name === "Bein HaShmashot") return "Sunset + 13.5 min (approx.)";
  return name;
}

export function getZmanDisplayTimes(zmanim: DayZmanim): ZmanDisplayTime[] {
  return [
    ...zmanim.periods.filter(p => p.boundaryTime && p.name !== "Bein HaShmashot").map(p => ({
      label: zmanDisplayLabel(p.name), time: p.boundaryTime!, color: p.color,
    })),
    ...(zmanim.alternateTimes ?? []),
  ].sort((a,b) => a.time.getTime() - b.time.getTime());
}

/** The display omits the legacy approximate twilight marker. */
export function getZmanDisplayPeriods(zmanim: DayZmanim): ZmanPeriod[] {
  const visible = zmanim.periods.filter(p => p.name !== "Bein HaShmashot");
  return visible.map((p,i) => ({ ...p, endHour: visible[i+1]?.startHour ?? p.endHour })).filter(p => p.endHour > p.startHour);
}
