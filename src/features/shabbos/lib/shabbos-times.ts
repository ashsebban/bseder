import { CandleLightingEvent, HavdalahEvent, HDate, HebrewCalendar, TimedEvent, flags } from "@hebcal/core";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { formatTimeInZone } from "@/features/calendar/lib/time-format";
import { getEffectiveHavdalahOpinion, getHavdalahOptions, HAVDALAH_OPINIONS } from "@/features/settings/lib/calendar-preferences";
import { addDays, startOfDay } from "@/lib/date";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";

export interface CandleTime { date: Date; time: string; /** Lit after nightfall, for a later day of Yom Tov. */ afterNightfall: boolean }
export interface ShabbosBlock {
  /** Identifies this Shabbos or Yom Tov, so the checklist starts fresh for each one. */
  key: string;
  title: string;
  /** The calendar library's name for the parsha; empty when Yom Tov replaces it. */
  parsha: string;
  hebrewDate: string;
  candles: CandleTime[];
  ends: { date: Date; time: string };
}
export interface UpcomingDay { date: Date; name: string; kind: "Yom Tov" | "Fast" | "Rosh Chodesh" | "Holiday" }

const LOOK_AHEAD_DAYS = 12;

/**
 * The Shabbos or Yom Tov happening now, or the next one. Runs from the first candle lighting to
 * Havdalah, so Yom Tov that leads straight into Shabbos is one block.
 */
export function getNextShabbos(now: Date, preferences: CalendarPreferences): ShabbosBlock | null {
  const location = resolveLocation(preferences);
  if (!location) return null;
  const events = HebrewCalendar.calendar({
    start: addDays(now, -4), end: addDays(now, LOOK_AHEAD_DAYS),
    candlelighting: true, sedrot: true, location, il: location.getIsrael(),
    ...getHavdalahOptions(getEffectiveHavdalahOpinion(preferences)),
  });
  const ends = events.filter((e): e is HavdalahEvent => e instanceof HavdalahEvent);
  const end = ends.find(e => e.eventTime > now);
  if (!end) return null;
  const previousEnd = ends.filter(e => e.eventTime <= now).pop()?.eventTime ?? new Date(0);
  const lights = events.filter((e): e is CandleLightingEvent =>
    e instanceof CandleLightingEvent && !(e instanceof HavdalahEvent) && e.eventTime > previousEnd && e.eventTime < end.eventTime);
  if (!lights.length) return null;

  const tzid = location.getTzid();
  const time = (at: Date) => formatTimeInZone(at, tzid, preferences.timeFormat);
  const firstDay = lights[0]!.getDate().abs() + 1, lastDay = end.getDate().abs();
  const names: string[] = [];
  let parsha = "", hasShabbos = false;
  for (let abs = firstDay; abs <= lastDay; abs += 1) if (new HDate(abs).getDay() === 6) hasShabbos = true;
  for (const event of events) {
    if (event instanceof TimedEvent) continue; // candle and Havdalah entries carry the day's flags too
    const abs = event.getDate().abs();
    if (abs < firstDay || abs > lastDay) continue;
    if (event.getDesc().startsWith("Parashat ")) parsha = event.render("en").replace(/^Parashat\s+/i, "").trim();
    // One name for a two-day Yom Tov: "Shavuot I" and "Shavuot II" are both "Shavuot".
    else if (event.getFlags() & flags.CHAG) {
      const name = event.render("en").replace(/\s+(?:[IV]+|\d{4})$/, "");
      if (!names.includes(name)) names.push(name);
    }
  }
  const title = names.length ? [...names, ...(hasShabbos ? ["Shabbos"] : [])].join(" & ") : parsha ? `Shabbos ${parsha}` : "Shabbos";
  return {
    key: end.getDate().greg().toDateString(),
    title,
    parsha,
    hebrewDate: new HDate(lastDay).renderGematriya(true),
    candles: lights.map((e, i) => ({
      date: e.getDate().greg(), time: time(e.eventTime),
      afterNightfall: i > 0 && e.getDate().getDay() !== 5,
    })),
    ends: { date: end.getDate().greg(), time: time(end.eventTime) },
  };
}

/** Yom Tov, fasts, Rosh Chodesh and other holidays, one line each, soonest first. */
export function getUpcomingDays(now: Date, preferences: CalendarPreferences, days = 60, limit = 5): UpcomingDay[] {
  const today = startOfDay(now);
  const seen = new Set<string>();
  const result: UpcomingDay[] = [];
  const events = HebrewCalendar.calendar({ start: today, end: addDays(today, days), il: resolveLocation(preferences)?.getIsrael() ?? false });
  for (const event of events) {
    if (event.getDesc() === "Ta'anit Bechorot") continue; // only for firstborns
    const f = event.getFlags();
    if (f & (flags.EREV | flags.CHOL_HAMOED | flags.SPECIAL_SHABBAT)) continue;
    if (f & flags.MODERN_HOLIDAY && !preferences.showModernHolidays) continue;
    if (f & flags.ROSH_CHODESH && !preferences.showRoshChodesh) continue;
    const kind = f & flags.CHAG ? "Yom Tov" : f & (flags.MAJOR_FAST | flags.MINOR_FAST) ? "Fast"
      : f & flags.ROSH_CHODESH ? "Rosh Chodesh"
      : f & (flags.MINOR_HOLIDAY | flags.MODERN_HOLIDAY | flags.CHANUKAH_CANDLES) ? "Holiday" : null;
    if (!kind) continue;
    const name = event.render("en").replace(/:.*$/, "").replace(/\s+(?:[IV]+|\d{4})$/, "").trim();
    if (seen.has(name)) continue;
    seen.add(name);
    result.push({ date: event.getDate().greg(), name, kind });
    if (result.length === limit) break;
  }
  return result;
}

/** When it ends by each opinion Beseder knows, earliest first, with theirs marked. */
export function havdalahTimes(day: Date, preferences: CalendarPreferences): { label: string; time: string; yours: boolean }[] {
  const location = resolveLocation(preferences);
  if (!location) return [];
  const chosen = getEffectiveHavdalahOpinion(preferences);
  return HAVDALAH_OPINIONS.flatMap(({ value, label }) => {
    const event = HebrewCalendar.calendar({ start: day, end: day, candlelighting: true, location, il: location.getIsrael(), ...getHavdalahOptions(value) })
      .find((e): e is HavdalahEvent => e instanceof HavdalahEvent);
    return event ? [{ label, yours: value === chosen, at: event.eventTime.getTime(), time: formatTimeInZone(event.eventTime, location.getTzid(), preferences.timeFormat) }] : [];
  }).sort((a, b) => a.at - b.at).map(({ label, time, yours }) => ({ label, time, yours }));
}
