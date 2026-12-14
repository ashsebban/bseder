import { useState, useEffect, useRef } from "react";
import {
  GOALS_STORAGE_UPDATED_EVENT,
  loadGoals,
  saveGoals,
  type GoalsStorageUpdatedDetail,
} from "@/features/goals/lib/goal-store";
import {
  DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT,
  loadDayAssignments,
  saveDayAssignments,
  getPersistableDayAssignments,
  type DayAssignmentsStorageUpdatedDetail,
  type DayAssignment,
} from "@/features/planner/lib/day-assignment-store";
import { fetchApi, isAbortError } from "@/lib/api-client";
import { isCompleteSyncSnapshot } from "@/lib/sync-hydration";
import type { Goal } from "@/features/goals/types/goal";


function canonical(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return JSON.stringify(value.map(v => canonical(v)));
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return JSON.stringify(Object.keys(obj).sort().filter(k => obj[k] !== undefined).map(k => [k, canonical(obj[k])]));
  }
  return JSON.stringify(value);
}

function reconcile<T extends { id: string }>(base: T[], local: T[], remote: T[]): { rows: T[]; conflict: boolean } {
  const b = new Map(base.map(x => [x.id, x]));
  const l = new Map(local.map(x => [x.id, x]));
  const r = new Map(remote.map(x => [x.id, x]));
  const rows: T[] = [];
  let conflict = false;
  const same = (a: unknown, c: unknown) => canonical(a) === canonical(c);
  for (const id of new Set([...b.keys(), ...l.keys(), ...r.keys()])) {
    const before = b.get(id), mine = l.get(id), theirs = r.get(id);
    if (same(before, mine)) { if (theirs) rows.push(theirs); continue; }
    if (same(before, theirs) || same(mine, theirs)) { if (mine) rows.push(mine); continue; }
    if (!before || !mine || !theirs) { conflict = true; if (mine) rows.push(mine); continue; }
    const old = before as Record<string, unknown>, m = mine as Record<string, unknown>, t = theirs as Record<string, unknown>;
    const merged = { ...theirs } as Record<string, unknown>;
    for (const key of new Set([...Object.keys(old), ...Object.keys(m), ...Object.keys(t)])) {
      if (same(old[key], m[key])) continue;
      if (!same(old[key], t[key]) && !same(m[key], t[key])) conflict = true;
      if (m[key] === undefined) delete merged[key]; else merged[key] = m[key];
    }
    rows.push(merged as T);
  }
  return { rows, conflict };
}
function readBaseline<T>(scope: string, kind: string): T[] | null {
  try {
    const value = JSON.parse(localStorage.getItem("beseder.sync.v1:" + scope + ":" + kind) ?? "null");
    return Array.isArray(value) ? value : null;
  } catch { return null; }
}
function writeBaseline(scope: string, kind: string, snapshot: string) {
  try { localStorage.setItem("beseder.sync.v1:" + scope + ":" + kind, snapshot); } catch {}
}

export function useGoalsSync(storageScope: string) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [dayAssignments, setDayAssignments] = useState<DayAssignment[]>([]);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  const storageLoaded = Boolean(storageScope) && loadedScope === storageScope;
  const [hydratedScope, setHydratedScope] = useState<string | null>(null);
  const serverHydrated = Boolean(storageScope) && hydratedScope === storageScope;

  const activeScope = useRef(storageScope);
  activeScope.current = storageScope;
  const goalRevision = useRef<string | null>(null);
  const assignmentRevision = useRef<string | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const goalsSnapshotRef = useRef("[]");
  const acknowledgedGoals = useRef<string | null>(null);
  const acknowledgedAssignments = useRef<string | null>(null);
  const assignmentsSnapshotRef = useRef("[]");

  useEffect(() => { goalsSnapshotRef.current = JSON.stringify(goals); }, [goals]);
  useEffect(() => { assignmentsSnapshotRef.current = JSON.stringify(dayAssignments); }, [dayAssignments]);

  // Load from localStorage after mount
  useEffect(() => {
    setSyncError(null);
    goalRevision.current = null;
    assignmentRevision.current = null;
    acknowledgedGoals.current = null;
    acknowledgedAssignments.current = null;
    if (!storageScope) {
      setGoals([]);
      setDayAssignments([]);
      setLoadedScope(null);
      setHydratedScope(null);
      return;
    }
    setGoals(loadGoals(storageScope));
    setDayAssignments(loadDayAssignments(storageScope));
    setLoadedScope(storageScope);
    setHydratedScope(null);
  }, [storageScope]);

  // Persist goals whenever they change (after initial load)
  useEffect(() => {
    if (storageLoaded && storageScope) saveGoals(storageScope, goals);
  }, [goals, storageLoaded, storageScope]);

  useEffect(() => {
    if (storageLoaded && storageScope) saveDayAssignments(storageScope, dayAssignments);
  }, [dayAssignments, storageLoaded, storageScope]);

  useEffect(() => {
    if (!storageScope) return;

    function handleGoalsUpdated(event: Event) {
      const detail = (event as CustomEvent<GoalsStorageUpdatedDetail>).detail;
      if (!detail || detail.storageScope !== storageScope) return;
      const nextSnapshot = JSON.stringify(detail.goals);
      if (nextSnapshot === goalsSnapshotRef.current) return;
      setGoals(detail.goals);
    }

    function handleAssignmentsUpdated(event: Event) {
      const detail = (event as CustomEvent<DayAssignmentsStorageUpdatedDetail>).detail;
      if (!detail || detail.storageScope !== storageScope) return;
      const nextSnapshot = JSON.stringify(detail.assignments);
      if (nextSnapshot === assignmentsSnapshotRef.current) return;
      setDayAssignments(detail.assignments);
    }

    window.addEventListener(GOALS_STORAGE_UPDATED_EVENT, handleGoalsUpdated as EventListener);
    window.addEventListener(DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT, handleAssignmentsUpdated as EventListener);
    return () => {
      window.removeEventListener(GOALS_STORAGE_UPDATED_EVENT, handleGoalsUpdated as EventListener);
      window.removeEventListener(DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT, handleAssignmentsUpdated as EventListener);
    };
  }, [storageScope]);

  // On mount: fetch from server after localStorage hydration — server wins
  useEffect(() => {
    if (!storageLoaded || !storageScope || serverHydrated) return;
    let cancelled = false;

    (async () => {
      const [goalsResult, assignmentsResult] = await Promise.allSettled([
        fetchApi<{ goals: Goal[]; revision: string }>("/api/goals"),
        fetchApi<{ assignments: DayAssignment[]; revision: string }>("/api/assignments"),
      ]);

      if (cancelled) return;

      if (goalsResult.status !== "fulfilled" || assignmentsResult.status !== "fulfilled" ||
          !isCompleteSyncSnapshot(goalsResult, assignmentsResult) ||
          !goalsResult.value.revision || !assignmentsResult.value.revision) {
        setHydratedScope(null);
        setSyncError("Could not load server data. Local changes are retained.");
        return;
      }
      const serverGoals = goalsResult.value.goals;
      const serverAssignments = assignmentsResult.value.assignments;
      const localGoals = loadGoals(storageScope);
      const localAssignments = getPersistableDayAssignments(loadDayAssignments(storageScope));
      const baseGoals = readBaseline<Goal>(storageScope, "goals");
      const baseAssignments = readBaseline<DayAssignment>(storageScope, "assignments");
      // Without a baseline, retain legacy local data but do not automatically
      // overwrite a nonempty server snapshot with an ambiguous cache.
      const g = reconcile(baseGoals ?? serverGoals, localGoals, serverGoals);
      const a = reconcile(baseAssignments ?? serverAssignments, localAssignments, serverAssignments);
      const ambiguous = (!baseGoals && localGoals.length > 0 && serverGoals.length > 0 && canonical(localGoals) !== canonical(serverGoals))
        || (!baseAssignments && localAssignments.length > 0 && serverAssignments.length > 0 && canonical(localAssignments) !== canonical(serverAssignments));
      if (g.conflict || a.conflict || ambiguous) {
        setSyncError("Local and server changes differ. Synchronization paused to protect your data.");
        setHydratedScope(null);
        return;
      }
      const nextGoals = !baseGoals && localGoals.length === 0 ? serverGoals : g.rows;
      const nextAssignments = !baseAssignments && localAssignments.length === 0 ? serverAssignments : a.rows;
      goalRevision.current = goalsResult.value.revision;
      assignmentRevision.current = assignmentsResult.value.revision;
      acknowledgedGoals.current = JSON.stringify(serverGoals);
      acknowledgedAssignments.current = JSON.stringify(serverAssignments);
      writeBaseline(storageScope, "goals", acknowledgedGoals.current);
      writeBaseline(storageScope, "assignments", acknowledgedAssignments.current);
      setGoals(nextGoals);
      setDayAssignments(nextAssignments);
      setSyncError(null);
      setHydratedScope(storageScope);
    })();

    return () => {
      cancelled = true;
    };
  }, [storageLoaded, storageScope, retryCount]);

  // Serialize writes: a new assignment must never arrive before its goal.
  useEffect(() => {
    if (!storageLoaded || !serverHydrated) return;
    let cancelled = false;
    const controller = new AbortController();
    const t = setTimeout(() => {
      saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
        if (cancelled) return;
        const goalSnapshot = JSON.stringify(goals);
        const assignments = getPersistableDayAssignments(dayAssignments);
        const assignmentSnapshot = JSON.stringify(assignments);
        try {
          if (goalSnapshot !== acknowledgedGoals.current) {
            const result = await fetchApi<{ revision: string }>("/api/goals", { method: "PUT", headers: { "X-Sync-Revision": goalRevision.current! }, body: JSON.stringify({ goals }), signal: controller.signal });
            if (activeScope.current !== storageScope) return;
            goalRevision.current = result.revision;
            acknowledgedGoals.current = goalSnapshot;
            writeBaseline(storageScope, "goals", goalSnapshot);
            if (cancelled) return;
          }
          if (assignmentSnapshot !== acknowledgedAssignments.current) {
            const result = await fetchApi<{ revision: string }>("/api/assignments", { method: "PUT", headers: { "X-Sync-Revision": assignmentRevision.current! }, body: JSON.stringify({ assignments }), signal: controller.signal });
            if (activeScope.current !== storageScope) return;
            assignmentRevision.current = result.revision;
            acknowledgedAssignments.current = assignmentSnapshot;
            writeBaseline(storageScope, "assignments", assignmentSnapshot);
            if (cancelled) return;
          }
          if (!cancelled) setSyncError(null);
        } catch (err) {
          if (!cancelled && !isAbortError(err)) setSyncError("Changes could not be synced. Retry when connected.");
        }
      });
    }, 750);
    return () => { cancelled = true; clearTimeout(t); };
  }, [goals, dayAssignments, storageLoaded, serverHydrated, retryCount]);

  useEffect(() => {
    const retry = () => setRetryCount(n => n + 1);
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, []);

  return {
    goals,
    setGoals,
    dayAssignments,
    setDayAssignments,
    storageLoaded,
    serverHydrated,
    syncError,
    retrySync: () => setRetryCount(n => n + 1),
  };
}
