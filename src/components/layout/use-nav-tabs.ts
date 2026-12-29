"use client";

import { useSyncExternalStore } from "react";
import { CalendarDays, Flame, MapPin, ShoppingBasket, Target, Waves, type LucideIcon } from "lucide-react";
import { loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import { NAV_CHANGED_EVENT } from "@/lib/nav-changed";
import { defaultTabs, loadTabs, pagesNotIn, type NavPage } from "@/lib/nav-tabs";

export const NAV_ICONS: Record<NavPage, LucideIcon> = { calendar: CalendarDays, goals: Target, shuls: MapPin, mikvahs: Waves, shabbos: Flame, shopping: ShoppingBasket };

function subscribe(sync: () => void) {
  window.addEventListener(NAV_CHANGED_EVENT, sync);
  window.addEventListener("storage", sync);
  return () => { window.removeEventListener(NAV_CHANGED_EVENT, sync); window.removeEventListener("storage", sync); };
}
/** The pages in the bar, and the rest. Read from this device, so the menus need no extra trip to the server. */
export function useNavTabs(userId: string | undefined): { tabs: NavPage[]; rest: NavPage[]; chosen: boolean } {
  const answer = useSyncExternalStore(subscribe, () => {
    const chosen = userId ? loadTabs(userId) : null;
    return chosen ? "chosen," + chosen.join() : "usual," + defaultTabs(userId ? loadCalendarPreferencesFromStorage(userId)?.gender : undefined).join();
  }, () => "usual," + defaultTabs(undefined).join());
  const [how, ...tabs] = answer.split(",") as [string, ...NavPage[]];
  return { tabs, rest: pagesNotIn(tabs), chosen: how === "chosen" };
}
