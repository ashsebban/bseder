import type { DayZmanim } from "./zmanim";

/** The next time to come today. Bein HaShmashot is left out: sunset, just before it, says it. */
export function nextZman(zmanim: DayZmanim, now: Date) {
  return zmanim.periods
    .filter(period => period.name !== "Bein HaShmashot" && period.boundaryTime && period.boundaryTime > now)
    .sort((a, b) => (a.boundaryTime?.getTime() ?? 0) - (b.boundaryTime?.getTime() ?? 0))[0];
}

export function formatRelativeZmanTime(date: Date, now: Date) {
  const minutes = Math.max(0, Math.ceil((date.getTime() - now.getTime()) / 60_000));
  if (minutes <= 1) return "now";
  if (minutes < 60) return `in ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) return `in ${hours} hr`;
  return `in ${hours} hr ${remainingMinutes} min`;
}
