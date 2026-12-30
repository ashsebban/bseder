import { buildScopedStorageKey } from "./user-scoped-browser-storage";
import { NAV_CHANGED_EVENT } from "./nav-changed";

/** Every page that can go in the bottom bar. The rest are under the profile picture, so nothing gets lost. */
export const NAV_PAGES = {
  calendar: { path: "/planner", label: "Calendar" },
  goals: { path: "/goals", label: "Goals" },
  shuls: { path: "/shuls", label: "Shuls" },
  mikvahs: { path: "/mikvahs", label: "Mikvahs" },
  shabbos: { path: "/shabbos", label: "Shabbos" },
  shopping: { path: "/shopping", label: "Shopping" },
  chavrusas: { path: "/chavrusas", label: "Chavrusas" },
  cookbook: { path: "/cookbook", label: "Cookbook" },
} as const;
export type NavPage = keyof typeof NAV_PAGES;
const ALL = Object.keys(NAV_PAGES) as NavPage[];
export const BAR_SIZE = 5;

export function defaultTabs(gender: string | undefined): NavPage[] {
  return ["calendar", "goals", gender === "female" ? "mikvahs" : "shuls", "shabbos", "shopping"];
}
/** Puts a page in a spot. If it already had one, the two trade places. */
export function placeTab(tabs: readonly NavPage[], spot: number, page: NavPage): NavPage[] {
  const old = tabs[spot];
  return tabs.map((tab, i) => i === spot ? page : tab === page && old ? old : tab);
}
/** Slides a page over to where another one is. */
export function moveTab(tabs: readonly NavPage[], page: NavPage, to: NavPage): NavPage[] {
  const from = tabs.indexOf(page), spot = tabs.indexOf(to);
  if (from < 0 || spot < 0) return [...tabs];
  const rest = tabs.filter(tab => tab !== page);
  return [...rest.slice(0, spot), page, ...rest.slice(spot)];
}
/** Dropped on another page, or tapped one after the other: move within the bar, or trade with one outside it. */
export function dropTab(tabs: readonly NavPage[], page: NavPage, on: NavPage): NavPage[] {
  if (tabs.includes(page) && tabs.includes(on)) return moveTab(tabs, page, on);
  const [inside, outside] = tabs.includes(page) ? [page, on] : [on, page];
  return tabs.includes(inside) ? placeTab(tabs, tabs.indexOf(inside), outside) : [...tabs];
}
export function readTabs(saved: string | null): NavPage[] | null {
  try {
    const kept: unknown = JSON.parse(saved ?? "null");
    // Chosen when the menu had four. Theirs stay where they are, and Shopping comes after them.
    const tabs = Array.isArray(kept) && kept.length === 4 ? [...kept, "shopping"] : kept;
    return Array.isArray(tabs) && tabs.length === BAR_SIZE && new Set(tabs).size === BAR_SIZE && tabs.every(t => ALL.includes(t)) ? tabs : null;
  } catch { return null; }
}
export const pagesNotIn = (tabs: readonly NavPage[]) => ALL.filter(page => !tabs.includes(page));

// Kept on this device and never sent to the server: whether someone keeps Mikvahs close is theirs to know.
const KEY = "beseder.nav-tabs.v1";
export function loadTabs(userId: string): NavPage[] | null {
  try { return readTabs(window.localStorage.getItem(buildScopedStorageKey(KEY, userId))); } catch { return null; }
}
/** null goes back to the usual ones. */
export function saveTabs(userId: string, tabs: NavPage[] | null): boolean {
  let saved = true;
  try {
    const key = buildScopedStorageKey(KEY, userId);
    if (tabs) window.localStorage.setItem(key, JSON.stringify(tabs)); else window.localStorage.removeItem(key);
  } catch { saved = false; }
  window.dispatchEvent(new Event(NAV_CHANGED_EVENT));
  return saved;
}
