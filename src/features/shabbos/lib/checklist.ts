import { buildScopedStorageKey } from "../../../lib/user-scoped-browser-storage";

const KEY = "beseder.shabbos-checklist.v1";
const DEFAULT_ITEMS = ["Confirm guests or where you’re eating", "Plan the menu and shop", "Cook and bake", "Set up candles", "Set timers and lights"];

export interface ChecklistItem { id: string; text: string }
export interface Checklist { items: ChecklistItem[]; doneFor: string; done: string[] }

export function defaultChecklist(): Checklist {
  return { items: DEFAULT_ITEMS.map((text, i) => ({ id: `default-${i}`, text })), doneFor: "", done: [] };
}

/** The list stays from week to week; the ticks belong to one Shabbos and clear for the next. */
export function checklistFor(list: Checklist, blockKey: string): Checklist {
  return list.doneFor === blockKey ? list : { ...list, doneFor: blockKey, done: [] };
}

export function loadChecklist(storageScope: string): Checklist {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(buildScopedStorageKey(KEY, storageScope)) ?? "null");
    if (!raw || typeof raw !== "object") return defaultChecklist();
    const { items, doneFor, done } = raw as Partial<Checklist>;
    if (!Array.isArray(items)) return defaultChecklist();
    return {
      items: items.filter(i => i && typeof i.id === "string" && typeof i.text === "string"),
      doneFor: typeof doneFor === "string" ? doneFor : "",
      done: Array.isArray(done) ? done.filter(d => typeof d === "string") : [],
    };
  } catch { return defaultChecklist(); }
}

export function saveChecklist(storageScope: string, list: Checklist): boolean {
  try {
    window.localStorage.setItem(buildScopedStorageKey(KEY, storageScope), JSON.stringify(list));
    return true;
  } catch { return false; }
}
