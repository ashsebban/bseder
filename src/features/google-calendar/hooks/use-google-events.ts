"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import type { GoogleEvent } from "../lib/events";

interface Answer { connected: boolean; events: GoogleEvent[]; partial: boolean }
const NONE: GoogleEvent[] = [];
const FRESH_MS = 60_000;

/** Google events from the first day to the last. Kept in this page's memory only. */
export function useGoogleEvents(userId: string, firstIso: string | null, lastIso: string | null) {
  const [state, setState] = useState<{ key: string; events: GoogleEvent[]; failed: boolean; partial: boolean } | null>(null);
  const key = userId && firstIso && lastIso ? `${userId}|${firstIso}|${lastIso}` : "";
  useEffect(() => {
    if (!key) return;
    let stopped = false, loadedAt = 0;
    async function load() {
      const from = new Date(firstIso + "T00:00:00"), to = new Date(lastIso + "T00:00:00");
      to.setDate(to.getDate() + 1);
      loadedAt = Date.now();
      try {
        const answer = await fetchApi<Answer>(`/api/google-calendar/events?${new URLSearchParams({ from: from.toISOString(), to: to.toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone })}`);
        if (!stopped) setState({ key, events: answer.events, failed: false, partial: answer.partial });
      } catch {
        // Keep showing what was there; say so rather than let a busy day look free.
        if (!stopped) setState(was => ({ key, events: was?.key === key ? was.events : NONE, failed: true, partial: false }));
      }
    }
    void load();
    const again = () => { if (document.visibilityState === "visible" && Date.now() - loadedAt > FRESH_MS) void load(); };
    document.addEventListener("visibilitychange", again);
    return () => { stopped = true; document.removeEventListener("visibilitychange", again); };
  }, [key, firstIso, lastIso]);
  const current = state?.key === key ? state : null;
  return { events: current?.events ?? NONE, problem: current?.failed ? "Google Calendar didn’t load, so some events may be missing." : current?.partial ? "One of your Google calendars didn’t load." : null };
}
