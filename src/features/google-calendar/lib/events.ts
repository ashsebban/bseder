/** What the app needs from Google's answers, and where each event goes on a day. */
export interface GoogleEvent {
  id: string;
  title: string;
  allDay: boolean;
  /** A time with its zone, or YYYY-MM-DD for all-day events. */
  start: string;
  /** For all-day events, the day after the last one, as Google gives it. */
  end: string;
  color: string | null;
  url: string | null;
}
export interface GoogleCalendarInfo { id: string; name: string; color: string | null; shown: boolean }

interface RawTime { date?: string; dateTime?: string }
export interface RawEvent {
  id?: string; status?: string; summary?: string; eventType?: string; htmlLink?: string;
  start?: RawTime; end?: RawTime; attendees?: { self?: boolean; responseStatus?: string }[];
}
export const safeColor = (value: unknown) => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : null;

/** Leaves out cancelled events, ones they said no to, and Google's "working from home" markers. */
export function toEvent(raw: RawEvent, calendarId: string, color: string | null): GoogleEvent | null {
  const allDay = !!raw.start?.date;
  const start = raw.start?.date ?? raw.start?.dateTime, end = raw.end?.date ?? raw.end?.dateTime;
  if (!raw.id || !start || !end || raw.status === "cancelled" || raw.eventType === "workingLocation") return null;
  if (raw.attendees?.some(a => a.self && a.responseStatus === "declined")) return null;
  return {
    id: `${calendarId}/${raw.id}`, title: raw.summary?.trim().slice(0, 300) || "Busy", allDay, start, end, color,
    url: raw.htmlLink?.startsWith("https://www.google.com/calendar/") ? raw.htmlLink : null,
  };
}

export interface PlacedEvent extends GoogleEvent { startMins: number; endMins: number }

/** One day's events, by the clock of the device showing them. One that crosses midnight is on both days. */
export function eventsOn(events: readonly GoogleEvent[], isoDate: string): { allDay: GoogleEvent[]; timed: PlacedEvent[] } {
  const dayStart = new Date(isoDate + "T00:00:00");
  const next = new Date(dayStart);
  next.setDate(next.getDate() + 1);
  const allDay: GoogleEvent[] = [], timed: PlacedEvent[] = [];
  const minutes = (at: Date) => at <= dayStart ? 0 : at >= next ? 1440 : at.getHours() * 60 + at.getMinutes();
  for (const event of events) {
    if (event.allDay) {
      if (event.start <= isoDate && isoDate < event.end) allDay.push(event);
      continue;
    }
    const start = new Date(event.start), end = new Date(event.end);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= next || end < dayStart) continue;
    if (end <= dayStart && start < dayStart) continue; // ended exactly at midnight
    if (start <= dayStart && end >= next) { allDay.push(event); continue; }
    const startMins = minutes(start);
    timed.push({ ...event, startMins, endMins: Math.max(startMins, minutes(end)) });
  }
  timed.sort((a, b) => a.startMins - b.startMins || a.endMins - b.endMins);
  return { allDay, timed };
}
