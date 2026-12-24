"use client";

import { useSyncExternalStore } from "react";
import { loadCalendarPreferencesFromStorage } from "@/features/settings/lib/calendar-preferences";
import { hasMikvahTab } from "@/features/mikvahs/lib/mikvah-tab";
import { NAV_CHANGED_EVENT } from "@/lib/nav-changed";

function subscribe(sync: () => void) {
  window.addEventListener(NAV_CHANGED_EVENT, sync);
  window.addEventListener("storage", sync);
  return () => { window.removeEventListener(NAV_CHANGED_EVENT, sync); window.removeEventListener("storage", sync); };
}

/** Who the menus are for. Read from this device, so the menus need no extra trip to the server. */
export function useNavAudience(userId: string | undefined) {
  const answer = useSyncExternalStore(subscribe, () => {
    if (!userId) return "";
    if (loadCalendarPreferencesFromStorage(userId)?.gender !== "female") return "";
    return hasMikvahTab(userId) ? "woman+mikvah" : "woman";
  }, () => "");
  return { isWoman: answer !== "", mikvahTab: answer === "woman+mikvah" };
}
