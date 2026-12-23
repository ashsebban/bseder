"use client";

import { useEffect, useState } from "react";
import {
  defaultCalendarPreferences,
  loadCalendarPreferencesFromStorage,
  saveCalendarPreferencesToStorage,
} from "@/features/settings/lib/calendar-preferences";
import { normalizeCalendarPreferences, toPersistedCalendarPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { updateCalendarPreferences } from "@/features/settings/actions/settings-actions";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";

function isBrowser() {
  return typeof window !== "undefined";
}

export function useCalendarPreferences(
  initialPreferences?: Partial<CalendarPreferences>,
  storageScope?: string,
) {
  const [preferences, setPreferencesState] = useState<CalendarPreferences>(
    normalizeCalendarPreferences(initialPreferences ?? defaultCalendarPreferences),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!isBrowser()) return;
    if (!storageScope) {
      setPreferencesState(normalizeCalendarPreferences(initialPreferences ?? defaultCalendarPreferences));
      setHydrated(false);
      return;
    }

    try {
      const parsed = loadCalendarPreferencesFromStorage(storageScope);
      // These two used to be saved in this browser only. If the account doesn't have them
      // yet, send this browser's copy up once, so other devices get them too.
      if (parsed && initialPreferences) {
        const upload = {
          ...(parsed.customLocation && !initialPreferences.customLocation && { customLocation: parsed.customLocation, locationKey: parsed.locationKey }),
          ...(parsed.missedBehavior === "forgive" && initialPreferences.missedBehavior !== "forgive" && { missedBehavior: parsed.missedBehavior }),
        };
        if (Object.keys(upload).length) void updateCalendarPreferences(toPersistedCalendarPreferences(normalizeCalendarPreferences({ ...initialPreferences, ...upload }))).catch(() => {});
      }
      if (parsed) {
        setPreferencesState(normalizeCalendarPreferences({
          ...(initialPreferences ?? {}),
          ...parsed,
          // A browser that never learned the choice takes it from the account.
          gender: parsed.gender === "male" || parsed.gender === "female" ? parsed.gender : initialPreferences?.gender,
        }));
      } else if (initialPreferences) {
        setPreferencesState(normalizeCalendarPreferences(initialPreferences));
      }
    } catch {
      // Ignore malformed saved preferences and fall back to defaults.
    } finally {
      setHydrated(true);
    }
  }, [initialPreferences, storageScope]);

  useEffect(() => {
    if (!isBrowser() || !hydrated || !storageScope) return;
    saveCalendarPreferencesToStorage(storageScope, preferences);
  }, [hydrated, preferences, storageScope]);

  const setPreferences = (next: CalendarPreferences | ((current: CalendarPreferences) => CalendarPreferences)) => {
    setPreferencesState((current) => normalizeCalendarPreferences(
      typeof next === "function" ? next(current) : next,
    ));
  };

  const updatePreference = <K extends keyof CalendarPreferences>(key: K, value: CalendarPreferences[K]) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  return {
    preferences,
    hydrated,
    setPreferences,
    updatePreference,
    resetPreferences: () => setPreferences(defaultCalendarPreferences),
  };
}
