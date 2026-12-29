"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import { changedIds, mergePlans } from "./merge-plan";
import { writeHere, type Here, type PlanPerson } from "./people";
import { EMPTY_PLAN, type PlanItem, type ShabbosPlan } from "./plan";

interface Loaded { plan: ShabbosPlan; revision: number; list: string; previous: ShabbosPlan | null; stores: string[]; people: PlanPerson[] }
export type SaveState = "saved" | "saving" | "failed";
/** How often an open plan looks for changes made elsewhere: more often while someone else has it open, and now and then in case someone just joined. */
const LOOK_EVERY = { together: 3_000, shared: 8_000, alone: 30_000 };
const SHOW_CHANGE_FOR = 4_000;
const NOBODY: PlanPerson[] = [];

/**
 * Loads the plan for one Shabbos or Yom Tov, or the shopping list, and saves each change a moment after it is made.
 * `firstTodo` is the getting-ready list to begin with when the account has never saved one.
 */
export function useShabbosPlan(date: string, firstTodo?: () => PlanItem[]) {
  const [plan, setPlan] = useState<ShabbosPlan | null>(null);
  const [previous, setPrevious] = useState<ShabbosPlan | null>(null);
  const [lastStores, setLastStores] = useState<string[]>([]);
  const [people, setPeople] = useState<PlanPerson[]>(NOBODY);
  /** What someone else just added or changed, pointed out for a moment. */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const here = useRef<Here | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [state, setState] = useState<SaveState>("saved");
  const startTodo = useRef(firstTodo);
  /** The last copy the server and this page agreed on. */
  const agreed = useRef({ plan: EMPTY_PLAN, revision: 0, list: "" });
  const pending = useRef<ShabbosPlan | null>(null);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((ids: string[]) => { if (ids.length) setFresh(new Set(ids)); }, []);
  useEffect(() => {
    if (!fresh.size) return;
    const fade = setTimeout(() => setFresh(new Set()), SHOW_CHANGE_FOR);
    return () => clearTimeout(fade);
  }, [fresh]);

  const sharedRef = useRef(false);
  sharedRef.current = people.length > 0;
  const every = people.some(p => p.here) ? LOOK_EVERY.together : people.length ? LOOK_EVERY.shared : LOOK_EVERY.alone;

  const load = useCallback(async () => {
    const at = here.current ? `&at=${encodeURIComponent(writeHere(here.current))}` : "";
    const loaded = await fetchApi<Loaded>(`/api/shabbos-plan?date=${date}${at}`);
    setPrevious(loaded.previous);
    setLastStores(loaded.stores);
    setPeople(loaded.people);
    // Something changed here meanwhile. Saving it brings the two together.
    if (loaded.list === agreed.current.list && (pending.current || busy.current || loaded.revision <= agreed.current.revision)) return;
    pending.current = null;
    const todo = loaded.plan.todo ?? startTodo.current?.();
    const plan = todo ? { ...loaded.plan, todo } : loaded.plan;
    if (loaded.list === agreed.current.list && agreed.current.revision) show(changedIds(agreed.current.plan, plan));
    agreed.current = { plan, revision: loaded.revision, list: loaded.list };
    setPlan(plan);
  }, [date, show]);
  const retryLoad = useCallback(() => { setLoadFailed(false); load().catch(() => setLoadFailed(true)); }, [load]);
  useEffect(retryLoad, [retryLoad]);

  const flush = useCallback(async (keepalive = false) => {
    if (timer.current) clearTimeout(timer.current);
    if (busy.current || !pending.current) return;
    busy.current = true;
    const sending = pending.current;
    pending.current = null;
    const { plan: base, revision, list } = agreed.current;
    try {
      const saved = await fetchApi<{ revision: number; plan: ShabbosPlan; people: PlanPerson[] }>("/api/shabbos-plan", {
        method: "PUT", keepalive, body: JSON.stringify({ date, plan: sending, base, revision, list }),
      });
      agreed.current = { plan: saved.plan, revision: saved.revision, list };
      busy.current = false;
      setPeople(saved.people);
      show(changedIds(sending, saved.plan));
      const newer = pending.current as ShabbosPlan | null;
      if (newer) {
        const both = mergePlans(sending, newer, saved.plan);
        pending.current = both;
        setPlan(both);
        void flush();
      } else {
        setPlan(saved.plan);
        setState("saved");
      }
    } catch (error) {
      busy.current = false;
      if (error instanceof Error && error.message.includes("List changed")) {
        // This person joined or left a shared list in another window. Show the one they use now.
        await load().then(() => setState("saved"), () => setLoadFailed(true));
        return;
      }
      pending.current ??= sending;
      setState("failed");
    }
  }, [date, load, show]);

  const update = useCallback((next: ShabbosPlan) => {
    setPlan(next);
    pending.current = next;
    setState("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 600);
  }, [flush]);

  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === "hidden") { void flush(true); leave(); }
      else if (pending.current) void flush();
      else load().catch(() => {});
    };
    const online = () => void flush();
    const leave = () => { if (sharedRef.current) fetchApi(`/api/shabbos-plan?date=${date}&at=`, { keepalive: true }).catch(() => {}); };
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("online", online);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("online", online);
      void flush(true); // moving to another page in the app
      leave();
    };
  }, [date, flush, load]);

  useEffect(() => {
    const look = setInterval(() => { if (document.visibilityState === "visible" && !pending.current && !busy.current) load().catch(() => {}); }, every);
    return () => clearInterval(look);
  }, [every, load]);

  /** Says which part this person has open and whether they are typing, so the others can see it. */
  const setHere = useCallback((place: string, editing: boolean) => {
    if (here.current?.place === place && here.current.editing === editing) return;
    here.current = { place, editing };
    if (sharedRef.current && !pending.current && !busy.current) load().catch(() => {});
  }, [load]);

  return { plan, previous, lastStores, people, fresh, setHere, loadFailed, retryLoad, state, update, retrySave: () => void flush(), reload: () => load().catch(() => {}) };
}
