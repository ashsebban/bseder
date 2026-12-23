"use client";

import { useCalendarPreferences } from "@/features/settings/hooks/use-calendar-preferences";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { ShabbosView } from "./shabbos-view";

export function ShabbosWorkspace({ storageScope, initialPreferences }: { storageScope: string; initialPreferences: Partial<CalendarPreferences> }) {
  const { preferences } = useCalendarPreferences(initialPreferences, storageScope);
  return <ShabbosView preferences={preferences} storageScope={storageScope} />;
}
