import type { ShulGroup } from "@/features/shuls/types/minyan";

const STORAGE_PREFIX = "beseder.shuls.results.v7";
const FULL_CACHE_FRESH_MS = 15 * 60 * 1000;

export interface ShulsCacheEntry {
  shulGroups: ShulGroup[];
  fetchedAt: number;
  directoryLimited?: boolean;
}

export interface ShulsCacheReadResult {
  shulGroups: ShulGroup[];
  fresh: boolean;
  directoryLimited?: boolean;
}

export function getShulsCacheFreshMs(): number {
  return FULL_CACHE_FRESH_MS;
}

function storageKey(cacheKey: string): string {
  return `${STORAGE_PREFIX}::${cacheKey}`;
}

/** Age server-relative countdowns instead of reinterpreting times in the browser timezone. */
export function ageShulGroups(shulGroups:ShulGroup[],fetchedAt:number,now=Date.now()):ShulGroup[]{
  const elapsed=Math.max(0,Math.floor((now-fetchedAt)/60000));
  return shulGroups.map(group=>({...group,occurrences:group.occurrences.map(o=>({...o,minutesUntil:o.minutesUntil-elapsed}))}));
}

export function loadShulsCache(cacheKey: string, _dateOffset: number, now = new Date()): ShulsCacheReadResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(cacheKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShulsCacheEntry;
    if (!Array.isArray(parsed.shulGroups) || typeof parsed.fetchedAt !== "number") return null;

    return {
      shulGroups: ageShulGroups(parsed.shulGroups,parsed.fetchedAt,now.getTime()),
      fresh: now.getTime() - parsed.fetchedAt < (parsed.shulGroups.length?FULL_CACHE_FRESH_MS:120000),
      directoryLimited:parsed.directoryLimited??false,
    };
  } catch {
    return null;
  }
}

export function saveShulsCache(cacheKey: string, shulGroups: ShulGroup[], now = new Date(),directoryLimited=false): void {
  if (typeof window === "undefined") return;
  try {
    const entry: ShulsCacheEntry = {
      shulGroups,
      fetchedAt: now.getTime(),
      directoryLimited,
    };
    window.localStorage.setItem(storageKey(cacheKey), JSON.stringify(entry));
  } catch {
    // Ignore localStorage quota or privacy-mode failures.
  }
}
