import type { Gender } from "../../settings/types/calendar-preferences";

/**
 * Ready-made goals offered only to men. This is a halachic call: check with a rav before
 * adding more. It only affects what the library offers; goals someone has are never removed.
 */
const MEN_ONLY_GOAL_IDS = new Set(["__pack_tefillin__"]);

/** "unspecified" (accounts from before the question) are offered everything. */
export function isOfferedTo(goalId: string, gender: Gender): boolean {
  return gender !== "female" || !MEN_ONLY_GOAL_IDS.has(goalId);
}

/** A bundle is left out when any of its goals is, since "add all" would add that goal. */
export function isBundleOfferedTo(bundle: { goalIds: readonly string[] }, gender: Gender): boolean {
  return bundle.goalIds.every((id) => isOfferedTo(id, gender));
}
