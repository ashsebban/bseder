import { loadDevicePreferences } from "@/features/settings/lib/device-preferences";
import type { GeocodedLocation } from "./geocode";
import type { Prayer, ShulGroup } from "../types/minyan";

export interface ShulFilters {
  prayer: Prayer;
  nusach: "all" | "ashkenaz" | "sfard";
  distanceMi: 0.5 | 1 | 2 | 5;
  showShulsWithoutTimes: boolean;
}

const SHULS_SETTINGS_STORAGE_KEY = "beseder.shuls.settings.v1";
const CLOSEST_LIMIT_OPTIONS = [5, 10, 15, 20] as const;
export type ClosestLimit = typeof CLOSEST_LIMIT_OPTIONS[number];
export const DEFAULT_CLOSEST_LIMIT: ClosestLimit = 5;

export const DEFAULT_SHUL_FILTERS: ShulFilters = {
  prayer: "maariv",
  nusach: "all",
  distanceMi: 5,
  showShulsWithoutTimes: true,
};

function isPrayer(value: unknown): value is Prayer {
  return value === "shacharit" || value === "mincha" || value === "maariv";
}

function isNusachFilter(value: unknown): value is ShulFilters["nusach"] {
  return value === "all" || value === "ashkenaz" || value === "sfard";
}

function isDistanceFilter(value: unknown): value is ShulFilters["distanceMi"] {
  return value === 0.5 || value === 1 || value === 2 || value === 5;
}

function isClosestLimit(value: unknown): value is ClosestLimit {
  return typeof value === "number" && CLOSEST_LIMIT_OPTIONS.some((option) => option === value);
}

function getSettingsStorageKey(storageScope: string): string {
  return `${SHULS_SETTINGS_STORAGE_KEY}::${storageScope}`;
}

function loadPersistedShulsSettings(storageScope: string): {
  filters?: ShulFilters;
  manualLocation?: GeocodedLocation | null;
  closestLimit?: ClosestLimit;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getSettingsStorageKey(storageScope));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      filters?: Partial<ShulFilters>;
      manualLocation?: Partial<GeocodedLocation> | null;
      closestLimit?: unknown;
    };
    const filters = parsed.filters;
    const nextFilters = filters &&
      isPrayer(filters.prayer) &&
      isNusachFilter(filters.nusach) &&
      isDistanceFilter(filters.distanceMi) &&
      typeof filters.showShulsWithoutTimes === "boolean"
        ? {
            prayer: filters.prayer,
            nusach: filters.nusach,
            distanceMi: filters.distanceMi,
            showShulsWithoutTimes: filters.showShulsWithoutTimes,
          }
        : undefined;
    const location = parsed.manualLocation;
    const nextManualLocation = location &&
      typeof location.lat === "number" &&
      typeof location.lng === "number" &&
      typeof location.label === "string"
        ? { lat: location.lat, lng: location.lng, label: location.label }
        : null;
    const nextClosestLimit = isClosestLimit(parsed.closestLimit) ? parsed.closestLimit : undefined;
    return { filters: nextFilters, manualLocation: nextManualLocation, closestLimit: nextClosestLimit };
  } catch {
    return null;
  }
}

export function savePersistedShulsSettings(
  storageScope: string,
  filters: ShulFilters,
  manualLocation: GeocodedLocation | null,
  closestLimit: ClosestLimit,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getSettingsStorageKey(storageScope),
      JSON.stringify({ filters, manualLocation, closestLimit }),
    );
  } catch {
    // Ignore localStorage quota or privacy-mode failures.
  }
}


export function readShulSearch(storageScope: string) {
  const stored = loadPersistedShulsSettings(storageScope);
  const device = loadDevicePreferences(storageScope);
  const rememberPrayer = !!stored?.filters && device.shulsPrayer === "remember";
  const base = device.rememberShulFilters && stored?.filters ? stored.filters : {
    ...DEFAULT_SHUL_FILTERS,
    distanceMi: device.shulsRadius,
    nusach: device.shulsNusach,
    showShulsWithoutTimes: device.shulsWithoutTimes,
  };
  return {
    device, rememberPrayer, manualLocation: stored?.manualLocation ?? null,
    filters: { ...base, prayer: rememberPrayer ? stored!.filters!.prayer : base.prayer },
  };
}

export function orderShuls(groups: ShulGroup[], sort: "nearest" | "soonest") {
  const next = (group: ShulGroup) => Math.min(...group.occurrences
    .filter(o => o.minutesUntil >= 0).map(o => o.minutesUntil));
  return [...groups].sort((a,b) => (sort === "soonest" && next(a) - next(b)) || a.distanceMiles - b.distanceMiles);
}
