import { addDays, startOfWeek, toIsoDate } from "../../../lib/date";
import { asDay } from "./history-edits";

// Use checklist dates, not timestamps. A week with no eligible days is neutral.
// The current period can extend a streak immediately, but is not a gap yet.
export function trackerStreaks(
  first: string,
  today: string,
  weekly: boolean,
  eligible: (date: string) => boolean,
  completed: ReadonlySet<string>,
  missed: ReadonlySet<string>,
) {
  let current = 0,
    best = 0;
  const step = weekly ? 7 : 1;
  let cursor = weekly ? startOfWeek(asDay(first)) : asDay(first);
  while (toIsoDate(cursor) <= today) {
    const period = Array.from({ length: step }, (_, i) =>
      toIsoDate(addDays(cursor, i)),
    );
    const dates = period.filter(eligible);
    if (dates.some((d) => d <= today && completed.has(d))) {
      current++;
      best = Math.max(current, best);
    } else if (
      dates.length &&
      dates.every((d) => d < today || (d === today && missed.has(d)))
    ) {
      current = 0;
    }
    cursor = addDays(cursor, step);
  }
  return { current, best };
}
