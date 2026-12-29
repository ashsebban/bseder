const DEFAULT_LOCALE = "en-US";

export function parseIsoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return null;
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return startOfDay(date);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

/** Parse an ISO date string to a UTC midnight Date, suitable for DB storage. */
export function isoToUtcDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Combine an ISO date and HH:MM time string into a UTC DateTime for DB storage. */
export function isoAndHHMMToUtcDateTime(isoDate: string, hhmm: string): Date {
  const [y, mo, d] = isoDate.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, mi));
}

export function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return startOfDay(next);
}

export function addMonths(date: Date, amount: number): Date {
  const targetMonthIndex = date.getMonth() + amount;
  const targetYear = date.getFullYear() + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDayOfTargetMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const nextDay = Math.min(date.getDate(), lastDayOfTargetMonth);
  return new Date(targetYear, normalizedMonth, nextDay);
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 0): Date {
  const day = (startOfDay(date).getDay() - weekStartsOn + 7) % 7;
  return addDays(date, -day);
}

export function endOfWeek(date: Date, weekStartsOn: 0 | 1 = 0): Date {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function formatMonthLabel(date: Date, locale = DEFAULT_LOCALE): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatWeekRangeLabel(start: Date, end: Date, locale = DEFAULT_LOCALE): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  });
  return `${formatter.format(start)} - ${formatter.format(end)}`;
}

export function getRelativeDayLabel(date: Date, now = startOfDay(new Date())): string {
  if (isSameDay(date, now)) return "Today";
  if (isSameDay(date, addDays(now, 1))) return "Tomorrow";
  if (isSameDay(date, addDays(now, -1))) return "Yesterday";
  return new Intl.DateTimeFormat(DEFAULT_LOCALE, { weekday: "long" }).format(date);
}

const DAY_TEXT = {
  /** "Wed, Dec 30" */ short: { weekday: "short", month: "short", day: "numeric" },
  /** "Wednesday, December 30" */ long: { weekday: "long", month: "long", day: "numeric" },
  /** "Wednesday" */ weekday: { weekday: "long" },
  /** "Dec 30" */ brief: { month: "short", day: "numeric" },
  /** "Dec 30, 2026" */ dated: { month: "short", day: "numeric", year: "numeric" },
  /** "December 30, 2026" */ full: { month: "long", day: "numeric", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;
/** How every day is written. Takes a date, or text such as "2026-12-30". */
export function dayText(day: Date | string, how: keyof typeof DAY_TEXT = "short"): string {
  return (typeof day === "string" ? new Date(day + "T12:00:00") : day).toLocaleDateString("en-US", DAY_TEXT[how]);
}
