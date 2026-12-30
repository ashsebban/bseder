// One clock for everyone, so that a day's totals don't depend on where the server is.
const NEW_YORK = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** The day in New York, YYYY-MM-DD. */
export const usageDay = (at: Date) => NEW_YORK.format(at);
export const daysBefore = (day: string, days: number) => new Date(Date.parse(day + "T00:00:00Z") - days * 86_400_000).toISOString().slice(0, 10);
/** The moment a day begins in New York: 4:00 UTC in summer, 5:00 in winter. */
export function dayStart(day: string): Date {
  const summer = new Date(day + "T04:00:00Z");
  return usageDay(summer) === day ? summer : new Date(day + "T05:00:00Z");
}
