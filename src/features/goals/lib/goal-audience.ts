import type { Gender } from "../../settings/types/calendar-preferences";

/**
 * Which ready-made goals each version of the app has. This is partly a halachic call: check with a
 * rav before changing it. Anyone can still make a goal of their own for something left out.
 */
const MEN_ONLY_GOAL_IDS: ReadonlySet<string> = new Set([
  "__pack_tefillin__", "__pack_shema_morning__", "__pack_maariv__", "__pack_daf_yomi__", "__pre_shnayim_mikrah__",
]);
const WOMEN_ONLY_GOAL_IDS: ReadonlySet<string> = new Set([
  "__pre_daily_tefillah__", "__pre_daily_tehillim__", "__pack_nishmas__", "__pre_meal_for_family__",
]);

/** "unspecified" (accounts from before the question) keep what they had: the men's list. */
export function isOfferedTo(goalId: string, gender: Gender): boolean {
  return !(gender === "female" ? MEN_ONLY_GOAL_IDS : WOMEN_ONLY_GOAL_IDS).has(goalId);
}

/** A bundle is left out when any of its goals is, since "add all" would add that goal. */
export function isBundleOfferedTo(bundle: { goalIds: readonly string[] }, gender: Gender): boolean {
  return bundle.goalIds.every((id) => isOfferedTo(id, gender));
}

const WOMEN_CATEGORIES_FIRST = ["Shabbos", "Tefila", "Tzedakah & Chesed", "Growth"];
const WOMEN_GOALS_FIRST = ["__pre_candles__", "__pre_hafrashas_challah__", "__pre_daily_tefillah__", "__pre_daily_tehillim__"];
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
