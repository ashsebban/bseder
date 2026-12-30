"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { BookOpen, CalendarDays, ChefHat, ContactRound, Flame, MapPin, ShoppingBasket, Target, Waves, type LucideIcon } from "lucide-react";
import { fetchApi } from "@/lib/api-client";
import { loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import { NAV_CHANGED_EVENT } from "@/lib/nav-changed";
import { BAR_SIZE, defaultOrder, lastUser, loadOrder, rememberUser, type NavPage } from "@/lib/nav-tabs";

export const NAV_ICONS: Record<NavPage, LucideIcon> = { calendar: CalendarDays, goals: Target, shuls: MapPin, mikvahs: Waves, shabbos: Flame, people: ContactRound, shopping: ShoppingBasket, chavrusas: BookOpen, cookbook: ChefHat };

function subscribe(sync: () => void) {
  window.addEventListener(NAV_CHANGED_EVENT, sync);
  window.addEventListener("storage", sync);
  return () => { window.removeEventListener(NAV_CHANGED_EVENT, sync); window.removeEventListener("storage", sync); };
}
/** The pages in the menu, and the ones under More. Read from this device, so it needs no extra trip to the server. */
export function useNavTabs(userId: string | undefined): { order: NavPage[]; tabs: NavPage[]; rest: NavPage[]; chosen: boolean } {
  const answer = useSyncExternalStore(subscribe, () => {
    const who = userId ?? lastUser(), usual = defaultOrder(who ? loadCalendarPreferencesFromStorage(who)?.gender : undefined), chosen = who ? loadOrder(who, usual) : null;
    return (chosen ? "chosen," : "usual,") + (chosen ?? usual).join();
  }, () => "usual," + defaultOrder(undefined).join());
  useEffect(() => { if (userId) rememberUser(userId); }, [userId]);
  const [how, ...order] = answer.split(",") as [string, ...NavPage[]];
  return { order, tabs: order.slice(0, BAR_SIZE), rest: order.slice(BAR_SIZE), chosen: how === "chosen" };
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
