import { buildScopedStorageKey } from "../../../lib/user-scoped-browser-storage";
import { NAV_CHANGED_EVENT } from "../../../lib/nav-changed";

// Kept on this device and never sent to the server: whether a woman uses a mikvah is hers to know.
const KEY = "beseder.mikvah-tab.v1";

export function hasMikvahTab(userId: string): boolean {
  try { return window.localStorage.getItem(buildScopedStorageKey(KEY, userId)) === "on"; } catch { return false; }
}

export function setMikvahTab(userId: string, on: boolean): void {
  try {
    const key = buildScopedStorageKey(KEY, userId);
    if (on) window.localStorage.setItem(key, "on"); else window.localStorage.removeItem(key);
  } catch { /* Private browsing can refuse; the menu link still works. */ }
  window.dispatchEvent(new Event(NAV_CHANGED_EVENT));
}
