"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CalendarDays, ChefHat, Flame, MapPin, ShoppingBasket, Target, Users, Waves, type LucideIcon } from "lucide-react";
import { fetchApi } from "@/lib/api-client";
import { loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import { NAV_CHANGED_EVENT } from "@/lib/nav-changed";
import { defaultTabs, loadTabs, pagesNotIn, type NavPage } from "@/lib/nav-tabs";

export const NAV_ICONS: Record<NavPage, LucideIcon> = { calendar: CalendarDays, goals: Target, shuls: MapPin, mikvahs: Waves, shabbos: Flame, shopping: ShoppingBasket, chavrusas: Users, cookbook: ChefHat };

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

let asked: { userId: string; at: number; waiting: Promise<number> } | null = null;
/** Pages where someone is waiting for an answer, for a dot in the menu. Asked at most once a minute. */
export function useWaitingPages(userId: string | undefined): ReadonlySet<NavPage> {
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let gone = false;
    const look = () => {
      if (document.visibilityState !== "visible") return;
      if (!asked || asked.userId !== userId || Date.now() - asked.at > 60_000)
        asked = { userId, at: Date.now(), waiting: fetchApi<{ waiting: number }>("/api/chavrusas?waiting").then(r => r.waiting, () => 0) };
      void asked.waiting.then(n => { if (!gone) setWaiting(n); });
    };
    const again = () => { asked = null; look(); };
    look();
    document.addEventListener("visibilitychange", look);
    window.addEventListener(WAITING_CHANGED, again);
    return () => { gone = true; document.removeEventListener("visibilitychange", look); window.removeEventListener(WAITING_CHANGED, again); };
  }, [userId]);
  return waiting ? SOME : NONE;
}
export const WAITING_CHANGED = "beseder-waiting-changed";
const NONE: ReadonlySet<NavPage> = new Set(), SOME: ReadonlySet<NavPage> = new Set(["chavrusas"]);
