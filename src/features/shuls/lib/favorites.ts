import type { MinyanOccurrence, StoredFavorite } from "../types/minyan";

const key = (scope: string) => `beseder.favorite-shuls::${scope}`;

export function loadFavorites(storageScope: string): StoredFavorite[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key(storageScope)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((f): f is StoredFavorite => f && typeof f.id === "string" && typeof f.shulName === "string" && typeof f.address === "string" && typeof f.nusach === "string") : [];
  } catch { return []; }
}

export function getFavoriteIds(storageScope: string): Set<string> { return new Set(loadFavorites(storageScope).map(f => f.id)); }

export function addFavorite(storageScope: string, occurrence: MinyanOccurrence): void {
  const favorites = loadFavorites(storageScope);
  if (!favorites.some(f => f.id === occurrence.shulId)) {
    favorites.push({ id: occurrence.shulId, shulName: occurrence.shulName, address: occurrence.address, nusach: occurrence.nusach });
    localStorage.setItem(key(storageScope), JSON.stringify(favorites));
  }
}

export function removeFavorite(storageScope: string, shulId: string): void {
  localStorage.setItem(key(storageScope), JSON.stringify(loadFavorites(storageScope).filter(f => f.id !== shulId)));
}
