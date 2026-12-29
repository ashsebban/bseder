import { buildScopedStorageKey } from "../../../lib/user-scoped-browser-storage";
import type { PlanItem } from "./plan";

const KEY = "beseder.shabbos-checklist.v1";
const DEFAULT_ITEMS = ["Confirm guests or where you’re eating", "Plan the menu and shop", "Cook and bake", "Set up candles", "Set timers and lights"];

/**
 * The list to begin with. It used to be kept on the device, so one already made here is used; `blockKey` is the
 * Shabbos its ticks have to be for. After the first change it is saved with the plan.
 */
export function firstChecklist(saved: string | null, blockKey: string): PlanItem[] {
  try {
    const { items, doneFor, done } = JSON.parse(saved ?? "null") as { items: unknown; doneFor?: unknown; done?: unknown };
    if (Array.isArray(items)) return items
      .filter((i): i is { id: string; text: string } => typeof i?.id === "string" && !!i.id && typeof i.text === "string" && !!i.text.trim()).slice(0, 60)
      .map(i => ({ id: i.id.slice(0, 64), text: i.text.trim().slice(0, 120), done: doneFor === blockKey && Array.isArray(done) && done.includes(i.id) }));
  } catch { /* Start with the usual ones. */ }
  return DEFAULT_ITEMS.map((text, i) => ({ id: `default-${i}`, text, done: false }));
}
export function deviceChecklist(storageScope: string, blockKey: string): PlanItem[] {
  let saved: string | null = null;
  try { saved = window.localStorage.getItem(buildScopedStorageKey(KEY, storageScope)); } catch { /* Same as none. */ }
  return firstChecklist(saved, blockKey);
}
