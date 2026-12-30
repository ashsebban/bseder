import { buildScopedStorageKey } from "./user-scoped-browser-storage";
import { NAV_CHANGED_EVENT } from "./nav-changed";

/** Every page. The first four of someone's order are in the menu, and the rest are under More. */
export const NAV_PAGES = {
  calendar: { path: "/planner", label: "Calendar" },
  goals: { path: "/goals", label: "Goals" },
  shuls: { path: "/shuls", label: "Shuls" },
  mikvahs: { path: "/mikvahs", label: "Mikvahs" },
  shabbos: { path: "/shabbos", label: "Shabbos" },
  people: { path: "/people", label: "People" },
  shopping: { path: "/shopping", label: "Shopping" },
  chavrusas: { path: "/chavrusas", label: "Chavrusas" },
  cookbook: { path: "/cookbook", label: "Cookbook" },
} as const;
export type NavPage = keyof typeof NAV_PAGES;
const ALL = Object.keys(NAV_PAGES) as NavPage[];
export const BAR_SIZE = 4;

export function defaultOrder(gender: string | undefined): NavPage[] {
  const [near, other]: NavPage[] = gender === "female" ? ["mikvahs", "shuls"] : ["shuls", "mikvahs"];
  return ["calendar", "goals", near!, "shabbos", "people", "shopping", "chavrusas", "cookbook", other!];
}
/** Slides a page to where another one is. The ones between make room. */
export function movePage(order: readonly NavPage[], page: NavPage, to: NavPage): NavPage[] {
  const from = order.indexOf(page), spot = order.indexOf(to);
  if (from < 0 || spot < 0) return [...order];
  const rest = order.filter(p => p !== page);
  return [...rest.slice(0, spot), page, ...rest.slice(spot)];
}
/** Two pages trade places. */
export const switchPages = (order: readonly NavPage[], a: NavPage, b: NavPage): NavPage[] => order.map(p => p === a ? b : p === b ? a : p);

/** What was saved, whenever that was. An older menu had fewer pages: those keep their order, and the others come after them. */
export function readOrder(saved: string | null, usual: readonly NavPage[]): NavPage[] | null {
  try {
    const kept: unknown = JSON.parse(saved ?? "null");
    if (!Array.isArray(kept)) return null;
    const known = [...new Set(kept)].filter((p): p is NavPage => ALL.includes(p));
    return known.length < BAR_SIZE ? null : [...known, ...usual.filter(p => !known.includes(p))];
  } catch { return null; }
}

// Kept on this device and never sent to the server: whether someone keeps Mikvahs close is theirs to know.
const KEY = "beseder.nav-tabs.v1", LAST = "beseder.nav-tabs.last-user";
export function loadOrder(userId: string, usual: readonly NavPage[]): NavPage[] | null {
  try { return readOrder(window.localStorage.getItem(buildScopedStorageKey(KEY, userId)), usual); } catch { return null; }
}
/** null goes back to the usual order. */
export function saveOrder(userId: string, order: NavPage[] | null): boolean {
  let saved = true;
  try {
    const key = buildScopedStorageKey(KEY, userId);
    if (order) window.localStorage.setItem(key, JSON.stringify(order)); else window.localStorage.removeItem(key);
  } catch { saved = false; }
  window.dispatchEvent(new Event(NAV_CHANGED_EVENT));
  return saved;
}
/** Who was here last, so their own menu shows right away instead of the usual one until we hear who it is. Forgotten on signing out. */
export function lastUser(): string | undefined { try { return window.localStorage.getItem(LAST) ?? undefined; } catch { return undefined; } }
export function rememberUser(userId: string | null) {
  try { if (userId) window.localStorage.setItem(LAST, userId); else window.localStorage.removeItem(LAST); } catch { /* The usual menu shows for a moment, as before. */ }
}
