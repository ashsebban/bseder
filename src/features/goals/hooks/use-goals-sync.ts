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
    if (!storageLoaded || !storageScope) return;
    let cancelled = false;

    (async () => {
      const [goalsResult, assignmentsResult] = await Promise.allSettled([
        fetchApi<{ goals: Goal[]; revision: string }>("/api/goals"),
        fetchApi<{ assignments: DayAssignment[]; revision: string }>("/api/assignments"),
      ]);

      if (cancelled) return;

      if (goalsResult.status === "fulfilled" && Array.isArray(goalsResult.value?.goals)) {
        const serverGoals = goalsResult.value.goals;
        goalRevision.current = goalsResult.value.revision ?? null;
        acknowledgedGoals.current = JSON.stringify(serverGoals);
        setGoals((current) => {
          const serverMap = new Map(serverGoals.map((g) => [g.id, g]));
          const localOnly = current.filter((g) => !serverMap.has(g.id));
          const merged = serverGoals.map((serverG) => {
            const localG = current.find((g) => g.id === serverG.id);
            if (!localG) return serverG;
            const serverDates = serverG.completedDates ?? [];
            const localDates = localG.completedDates ?? [];
            const localAhead = localDates.filter((d) => !serverDates.includes(d));
            if (localAhead.length === 0) return serverG;
            return { ...serverG, completedDates: [...serverDates, ...localAhead] };
          });
          return localOnly.length > 0 ? [...localOnly, ...merged] : merged;
        });
      } else if (goalsResult.status === "rejected") {
        console.error("[goals-workspace] fetch goals failed:", goalsResult.reason);
      }

      if (assignmentsResult.status === "fulfilled" && Array.isArray(assignmentsResult.value?.assignments)) {
        const serverAssignments = assignmentsResult.value.assignments;
        assignmentRevision.current = assignmentsResult.value.revision ?? null;
        acknowledgedAssignments.current = JSON.stringify(getPersistableDayAssignments(serverAssignments));
        setDayAssignments((current) => {
          const serverIds = new Set(serverAssignments.map((a) => a.id));
          const localOnly = current.filter((a) => !serverIds.has(a.id));
          const merged = serverAssignments.map((serverA) => {
            const localA = current.find((a) => a.id === serverA.id);
            return localA?.completed && !serverA.completed ? localA : serverA;
          });
          return localOnly.length > 0 ? [...localOnly, ...merged] : merged;
        });
      } else if (assignmentsResult.status === "rejected") {
        console.error("[goals-workspace] fetch assignments failed:", assignmentsResult.reason);
      }

      if (isCompleteSyncSnapshot(goalsResult, assignmentsResult) && goalRevision.current && assignmentRevision.current) {
        setHydratedScope(storageScope);
      } else {
        // A failed or malformed GET must never enable destructive snapshot PUTs.
        setHydratedScope(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [storageLoaded, storageScope]);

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
            if (cancelled) return;
          }
          if (assignmentSnapshot !== acknowledgedAssignments.current) {
            const result = await fetchApi<{ revision: string }>("/api/assignments", { method: "PUT", headers: { "X-Sync-Revision": assignmentRevision.current! }, body: JSON.stringify({ assignments }), signal: controller.signal });
            if (activeScope.current !== storageScope) return;
            assignmentRevision.current = result.revision;
            acknowledgedAssignments.current = assignmentSnapshot;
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
