import type { CalendarPreferences, HavdalahOpinion, Nusach } from "@/features/settings/types/calendar-preferences";
import { NAV_CHANGED_EVENT } from "../../../lib/nav-changed";
import { buildScopedStorageKey, purgeLegacyPlannerStorage } from "../../../lib/user-scoped-browser-storage";

export const CALENDAR_PREFERENCES_STORAGE_KEY = "planner.calendar-preferences.v1";

export const NUSACH_HAVDALAH: Record<Nusach, HavdalahOpinion> = {
  ashkenaz: "42",
  sfard: "72",
  sephardi: "tzeit-8_5",
  temanim: "tzeit-8_5",
  chabad: "50",
  custom: "tzeit-8_5",
};

export const HAVDALAH_OPINIONS: { value: HavdalahOpinion; label: string }[] = [
  { value: "tzeit-8_5", label: "Nightfall (8.5°)" }, { value: "42", label: "42 min after sunset" },
  { value: "50", label: "50 min after sunset" }, { value: "72", label: "72 min after sunset" },
];

export function getEffectiveHavdalahOpinion(
  preferences: Pick<CalendarPreferences, "nusach" | "havdalahMode" | "havdalahOpinion">,
): HavdalahOpinion {
  if (preferences.havdalahMode === "nusach") {
    return NUSACH_HAVDALAH[preferences.nusach];
  }
  return preferences.havdalahOpinion;
}

export const defaultCalendarPreferences: CalendarPreferences = {
  locationKey: "new-york",
  nusach: "ashkenaz",
  havdalahMode: "nusach",
  observanceLevel: "unknown",
  gender: "unspecified",
  timeFormat: "12h",
  showHebrewDates: true,
  havdalahOpinion: "tzeit-8_5",
  showParsha: true,
  showOutsideMonthDays: true,
  showModernHolidays: false,
  weekStartsOn: 0,
  defaultView: "week",
  showRoshChodesh: true,
  timelineSnapMins: 15,
  timelineDefaultDurationMins: 30,
  showHebrewDatesOnGoals: false,
  hebrewDateFormat: "english",
  hebrewDateIncludeYear: false,
  missedBehavior: "punish",
};

export function getHavdalahOptions(opinion: HavdalahOpinion) {
  switch (opinion) {
    case "42":
      return { havdalahMins: 42 };
    case "50":
      return { havdalahMins: 50 };
    case "72":
      return { havdalahMins: 72 };
    case "tzeit-8_5":
    default:
      return { havdalahDeg: 8.5 };
  }
}

export function getScopedCalendarPreferencesStorageKey(storageScope: string): string {
  return buildScopedStorageKey(CALENDAR_PREFERENCES_STORAGE_KEY, storageScope);
}

export function loadCalendarPreferencesFromStorage(storageScope: string): Partial<CalendarPreferences> | null {
  if (typeof window === "undefined") return null;
  try {
    purgeLegacyPlannerStorage();
    const raw = window.localStorage.getItem(getScopedCalendarPreferencesStorageKey(storageScope));
    if (!raw) return null;
    return JSON.parse(raw) as Partial<CalendarPreferences>;
  } catch {
    return null;
  }
}

export function saveCalendarPreferencesToStorage(
  storageScope: string,
  preferences: Partial<CalendarPreferences>,
): void {
  if (typeof window === "undefined") return;
  try {
    purgeLegacyPlannerStorage();
    window.localStorage.setItem(
      getScopedCalendarPreferencesStorageKey(storageScope),
      JSON.stringify(preferences),
    );
    window.dispatchEvent(new Event(NAV_CHANGED_EVENT));
  } catch {
    // Ignore localStorage failures.
  }
}
