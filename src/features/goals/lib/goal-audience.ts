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

/** Kept out of the ready-made packs for women; each goal in them can still be added on its own. */
const NOT_SUGGESTED_TO_WOMEN = new Set(["bundle_full_davening"]);
export function isBundleSuggestedTo(bundle: { id: string; goalIds: readonly string[] }, gender: Gender): boolean {
  return isBundleOfferedTo(bundle, gender) && !(gender === "female" && NOT_SUGGESTED_TO_WOMEN.has(bundle.id));
}

const WOMEN_CATEGORIES_FIRST = ["Shabbos", "Tzedakah & Chesed", "Growth"];
const WOMEN_GOALS_FIRST = ["__pre_candles__", "__pre_hafrashas_challah__", "__pre_tehillim__"];
const rank = (list: readonly string[], value: string) => { const at = list.indexOf(value); return at < 0 ? list.length : at; };

/** Order only: nothing is added or left out. */
export function orderCategoriesFor<T extends string>(categories: readonly T[], gender: Gender): T[] {
  if (gender !== "female") return [...categories];
  return [...categories].sort((a, b) => rank(WOMEN_CATEGORIES_FIRST, a) - rank(WOMEN_CATEGORIES_FIRST, b));
}
export function orderGoalsFor<T extends { id: string; category: string }>(goals: readonly T[], gender: Gender): T[] {
  if (gender !== "female") return [...goals];
  return [...goals].sort((a, b) => rank(WOMEN_GOALS_FIRST, a.id) - rank(WOMEN_GOALS_FIRST, b.id)
    || rank(WOMEN_CATEGORIES_FIRST, a.category) - rank(WOMEN_CATEGORIES_FIRST, b.category));
}
