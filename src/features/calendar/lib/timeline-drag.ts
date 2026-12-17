export const DAY_MINUTES = 1440;

export interface TimelineDragPreview {
  title: string;
  start: number;
  duration: number;
  blocked: boolean;
}

/** Keep the whole event on the same day and on a valid snap boundary. */
export function snapTimelineStart(rawMinutes: number, snapMins: number, duration: number): number | null {
  if (!Number.isFinite(rawMinutes) || !Number.isInteger(snapMins) || snapMins < 1 ||
      !Number.isFinite(duration) || duration < 1 || duration > DAY_MINUTES) return null;
  const maxStart = Math.floor((DAY_MINUTES - duration) / snapMins) * snapMins;
  return Math.max(0, Math.min(maxStart, Math.round(rawMinutes / snapMins) * snapMins));
}

/** Existing events retain their grab offset. New items use the pointed-to slot. */
export function timelineDropStart(slot: number, snapMins: number, duration: number, translatedTop?: number, slotTop?: number): number | null {
  const raw = translatedTop !== undefined && slotTop !== undefined
    ? translatedTop - (slotTop - slot)
    : slot;
  return snapTimelineStart(raw, snapMins, duration);
}
