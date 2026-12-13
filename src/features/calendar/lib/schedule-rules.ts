/** Pure scheduling rules, shared by UI and persistence boundaries. */
export const MIN_SCHEDULE_DURATION = 5;
export const MINUTES_PER_DAY = 1440;
export function isScheduleTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export function validateSchedule(time: unknown, duration: number): string | null {
  if (!isScheduleTime(time)) return "Choose a valid start time.";
  if (!Number.isInteger(duration) || duration < MIN_SCHEDULE_DURATION || duration > MINUTES_PER_DAY) return "Choose a duration of 5–1440 minutes.";
  const [h,m] = time.split(":").map(Number);
  if (h * 60 + m + duration > MINUTES_PER_DAY) return "Choose an end time within this day.";
  return null;
}
