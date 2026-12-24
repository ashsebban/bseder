import type { Gender } from "../types/calendar-preferences";

export const UNDO_HOURS = 24;

export interface LastSwitch { at: Date | null; from: string | null }

/** When the last switch can still be undone, the version it came from and the deadline. */
export function openUndo(last: LastSwitch, now: Date): { from: Gender; until: Date } | null {
  if (!last.at || (last.from !== "male" && last.from !== "female" && last.from !== "unspecified")) return null;
  const until = new Date(last.at.getTime() + UNDO_HOURS * 3600_000);
  return now < until ? { from: last.from, until } : null;
}
