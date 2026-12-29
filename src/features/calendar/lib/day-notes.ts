const PREFIX = "bseder_scratch_";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

export function readNote(isoDate: string, store: Store = localStorage): string {
  try { return store.getItem(PREFIX + isoDate) ?? ""; } catch { return ""; }
}
/** False when the browser wouldn't keep it. */
export function writeNote(isoDate: string, text: string, store: Store = localStorage): boolean {
  try { if (text) store.setItem(PREFIX + isoDate, text); else store.removeItem(PREFIX + isoDate); return true; } catch { return false; }
}
export interface SavedNote { date: string; firstLine: string }
/** Every day with something written, newest first. */
export function savedNotes(store: Store = localStorage): SavedNote[] {
  const notes: SavedNote[] = [];
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const date = key.slice(PREFIX.length);
      const firstLine = (store.getItem(key) ?? "").split("\n").map(l => l.trim()).find(Boolean);
      if (firstLine && /^\d{4}-\d{2}-\d{2}$/.test(date)) notes.push({ date, firstLine });
    }
  } catch { /* Shown as none. */ }
  return notes.sort((a, b) => b.date.localeCompare(a.date));
}
