"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import type { ShabbosPlan } from "./plan";

interface Loaded { plan: ShabbosPlan; revision: number; previous: ShabbosPlan | null; stores?: string[] }
export type SaveState = "saved" | "saving" | "failed" | "replaced";

/** Loads the plan for one Shabbos or Yom Tov and saves each change a moment after it is made. */
export function useShabbosPlan(date: string | null) {
  const [plan, setPlan] = useState<ShabbosPlan | null>(null);
  const [previous, setPrevious] = useState<ShabbosPlan | null>(null);
  const [lastStores, setLastStores] = useState<string[]>([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [state, setState] = useState<SaveState>("saved");
  const revision = useRef(0);
  const pending = useRef<ShabbosPlan | null>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    if (!date) return; // No place chosen, so no Shabbos to plan yet.
    const loaded = await fetchApi<Loaded>(`/api/shabbos-plan?date=${date}`);
    revision.current = loaded.revision;
    setPlan(loaded.plan);
    setPrevious(loaded.previous);
    setLastStores(loaded.stores ?? []);
  }, [date]);
  const retryLoad = useCallback(() => { setLoadFailed(false); load().catch(() => setLoadFailed(true)); }, [load]);
  useEffect(retryLoad, [retryLoad]);

  const flush = useCallback(async (keepalive = false) => {
    if (timer.current) clearTimeout(timer.current);
    if (busy.current || !pending.current) return;
    busy.current = true;
    const sending = pending.current;
    pending.current = null;
    try {
      const saved = await fetchApi<{ revision: number }>("/api/shabbos-plan", {
        method: "PUT", keepalive, body: JSON.stringify({ date, plan: sending, revision: revision.current }),
      });
      revision.current = saved.revision;
      busy.current = false;
      if (pending.current) void flush(); else setState("saved");
    } catch (error) {
      busy.current = false;
      if (error instanceof Error && error.message.includes("Plan changed elsewhere")) {
        // Another device saved first. Show its copy rather than write over it.
        pending.current = null;
        await load().then(() => setState("replaced"), () => setLoadFailed(true));
        return;
      }
      pending.current ??= sending;
      setState("failed");
    }
  }, [date, load]);

  const update = useCallback((next: ShabbosPlan) => {
    setPlan(next);
    pending.current = next;
    setState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 600);
  }, [flush]);

  useEffect(() => {
    const leaving = () => { if (document.visibilityState === "hidden") void flush(true); };
    const online = () => void flush();
    document.addEventListener("visibilitychange", leaving);
    window.addEventListener("online", online);
    return () => {
      document.removeEventListener("visibilitychange", leaving);
      window.removeEventListener("online", online);
      void flush(true); // moving to another page in the app
    };
  }, [flush]);

  return { plan, previous, lastStores, loadFailed, retryLoad, state, update, retrySave: () => void flush() };
}
