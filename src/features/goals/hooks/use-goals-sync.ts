import { useState, useEffect, useRef } from "react";
import {
  GOALS_STORAGE_UPDATED_EVENT,
  loadGoals,
  saveGoals,
  normalizeGoals,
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

import {
  equivalent,
  planTrackerSync,
  type TrackerSnapshot,
  type Choices,
} from "@/lib/tracker-sync";

function readBaseline<T>(scope: string, kind: string): T[] | null {
  try {
    const value = JSON.parse(
      localStorage.getItem("beseder.sync.v1:" + scope + ":" + kind) ?? "null",
    );
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
function writeBaseline(scope: string, kind: string, snapshot: string) {
  try {
    localStorage.setItem("beseder.sync.v1:" + scope + ":" + kind, snapshot);
  } catch {}
}

// The server's answer when a save was based on an out-of-date copy (see app/api/goals/route.ts).
function isStaleCopyError(err: unknown) {
  return err instanceof Error && err.message.includes("Sync conflict: server data changed");
}

export function useGoalsSync(storageScope: string) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [dayAssignments, setDayAssignments] = useState<DayAssignment[]>([]);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);
  const storageLoaded = Boolean(storageScope) && loadedScope === storageScope;
  const [hydratedScope, setHydratedScope] = useState<string | null>(null);
  const serverHydrated =
    Boolean(storageScope) && hydratedScope === storageScope;

  const activeScope = useRef(storageScope);
  activeScope.current = storageScope;
  const goalRevision = useRef<string | null>(null);
  const assignmentRevision = useRef<string | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [review, setReview] = useState<{
    scope: string;
    snapshot: TrackerSnapshot;
    goalRev: string;
    assignmentRev: string;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const goalsSnapshotRef = useRef("[]");
  const acknowledgedGoals = useRef<string | null>(null);
  const acknowledgedAssignments = useRef<string | null>(null);
  const assignmentsSnapshotRef = useRef("[]");
  const autoMerges = useRef(0);

  useEffect(() => {
    goalsSnapshotRef.current = JSON.stringify(goals);
  }, [goals]);
  useEffect(() => {
    assignmentsSnapshotRef.current = JSON.stringify(dayAssignments);
  }, [dayAssignments]);

  // Load from localStorage after mount
  useEffect(() => {
    setSyncError(null);
    setReview(null);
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
    if (storageLoaded && storageScope)
      saveDayAssignments(storageScope, dayAssignments);
  }, [dayAssignments, storageLoaded, storageScope]);

  useEffect(() => {
    if (!storageScope) return;

    function handleGoalsUpdated(event: Event) {
      const detail = (event as CustomEvent<GoalsStorageUpdatedDetail>).detail;
      if (!detail || detail.storageScope !== storageScope) return;
      const nextSnapshot = JSON.stringify(detail.goals);
      if (nextSnapshot === goalsSnapshotRef.current) return;
      // Storage events are deferred. A newer save may have superseded this event.
      if (!equivalent(detail.goals, loadGoals(storageScope))) return;
      if (
        equivalent(detail.goals, JSON.parse(goalsSnapshotRef.current) as Goal[])
      )
        return;
      setGoals(detail.goals);
    }

    function handleAssignmentsUpdated(event: Event) {
      const detail = (event as CustomEvent<DayAssignmentsStorageUpdatedDetail>)
        .detail;
      if (!detail || detail.storageScope !== storageScope) return;
      const nextSnapshot = JSON.stringify(detail.assignments);
      if (nextSnapshot === assignmentsSnapshotRef.current) return;
      if (
        !equivalent(
          getPersistableDayAssignments(detail.assignments),
          getPersistableDayAssignments(loadDayAssignments(storageScope)),
        )
      )
        return;
      if (
        equivalent(
          detail.assignments,
          JSON.parse(assignmentsSnapshotRef.current) as DayAssignment[],
        )
      )
        return;
      setDayAssignments(detail.assignments);
    }

    window.addEventListener(
      GOALS_STORAGE_UPDATED_EVENT,
      handleGoalsUpdated as EventListener,
    );
    window.addEventListener(
      DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT,
      handleAssignmentsUpdated as EventListener,
    );
    return () => {
      window.removeEventListener(
        GOALS_STORAGE_UPDATED_EVENT,
        handleGoalsUpdated as EventListener,
      );
      window.removeEventListener(
        DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT,
        handleAssignmentsUpdated as EventListener,
      );
    };
  }, [storageScope]);

  function accept(
    snapshot: TrackerSnapshot,
    goalRev: string,
    assignmentRev: string,
    choices: Choices,
  ) {
    const result = planTrackerSync(snapshot, choices);
    if (result.invalid || result.differences.some((d) => !choices[d.key])) {
      setReview({ scope: storageScope, snapshot, goalRev, assignmentRev });
      setSyncError(
        "Review changes before syncing. Both copies have been kept.",
      );
      setHydratedScope(null);
      return;
    }
    goalRevision.current = goalRev;
    assignmentRevision.current = assignmentRev;
    const goalsJSON = JSON.stringify(snapshot.goals.server);
    const assignmentsJSON = JSON.stringify(snapshot.assignments.server);
    acknowledgedGoals.current = equivalent(result.goals, snapshot.goals.server)
      ? JSON.stringify(result.goals)
      : goalsJSON;
    acknowledgedAssignments.current = equivalent(
      result.assignments,
      snapshot.assignments.server,
    )
      ? JSON.stringify(result.assignments)
      : assignmentsJSON;
    writeBaseline(storageScope, "goals", goalsJSON);
    writeBaseline(storageScope, "assignments", assignmentsJSON);
    setGoals(result.goals);
    setDayAssignments(result.assignments);
    setSyncError(null);
    setReview(null);
    setHydratedScope(storageScope);
  }

  function resolve(choices: Choices) {
    if (!review || review.scope !== storageScope) return;
    const { snapshot, goalRev, assignmentRev } = review;
    if (
      !equivalent(snapshot.goals.local, loadGoals(storageScope)) ||
      !equivalent(
        snapshot.assignments.local,
        getPersistableDayAssignments(loadDayAssignments(storageScope)),
      )
    ) {
      setReview(null);
      setSyncError("Your records changed. Retry to review the latest copies.");
      return;
    }
    // Refetch before applying any decisions. Never apply a choice to a changed record.
    setReview(null);
    resolution.current = {
      snapshot,
      goalRev,
      assignmentRev,
      choices,
      scope: storageScope,
    };
    setRetryCount((n) => n + 1);
  }
  const resolution = useRef<{
    scope: string;
    snapshot: TrackerSnapshot;
    goalRev: string;
    assignmentRev: string;
    choices: Choices;
  } | null>(null);

  // Reconcile after both server snapshots and the local cache are ready
  useEffect(() => {
    if (!storageLoaded || !storageScope || serverHydrated) return;
    let cancelled = false;
    setReview(null);
    const decision = resolution.current;
    resolution.current = null;

    (async () => {
      const [goalsResult, assignmentsResult] = await Promise.allSettled([
        fetchApi<{ goals: Goal[]; revision: string }>("/api/goals"),
        fetchApi<{ assignments: DayAssignment[]; revision: string }>(
          "/api/assignments",
        ),
      ]);

      if (cancelled || activeScope.current !== storageScope) return;

      if (
        goalsResult.status !== "fulfilled" ||
        assignmentsResult.status !== "fulfilled" ||
        !isCompleteSyncSnapshot(goalsResult, assignmentsResult) ||
        !goalsResult.value.revision ||
        !assignmentsResult.value.revision
      ) {
        setHydratedScope(null);
        setSyncError("Could not load server data. Local changes are retained.");
        return;
      }
      const serverGoals = goalsResult.value.goals;
      const serverAssignments = assignmentsResult.value.assignments;
      const localGoals = loadGoals(storageScope);
      const localAssignments = getPersistableDayAssignments(
        loadDayAssignments(storageScope),
      );
      const baseGoals = readBaseline<Goal>(storageScope, "goals");
      const baseAssignments = readBaseline<DayAssignment>(
        storageScope,
        "assignments",
      );
      const snapshot: TrackerSnapshot = {
        goals: {
          base: baseGoals ? normalizeGoals(baseGoals) : null,
          local: localGoals,
          server: normalizeGoals(serverGoals),
        },
        assignments: {
          base: baseAssignments,
          local: localAssignments,
          server: serverAssignments,
        },
      };
      const goalRev = goalsResult.value.revision,
        assignmentRev = assignmentsResult.value.revision;
      const unchanged =
        decision?.scope === storageScope &&
        decision.goalRev === goalRev &&
        decision.assignmentRev === assignmentRev &&
        equivalent(decision.snapshot.goals.local, localGoals) &&
        equivalent(decision.snapshot.assignments.local, localAssignments);
      if (unchanged) {
        try {
          localStorage.setItem(
            "beseder.sync.review.v1:" + storageScope,
            JSON.stringify({ time: Date.now(), snapshot }),
          );
        } catch {
          setSyncError("Could not save a safety copy. No records changed.");
          return;
        }
      }
      accept(
        snapshot,
        goalRev,
        assignmentRev,
        unchanged ? decision.choices : {},
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [storageLoaded, storageScope, retryCount]);

  // Sends whatever this device changed since the server last acknowledged it. Every write
  // carries the revision it was based on, so the server refuses a write made from an
  // out-of-date copy instead of letting it delete what another device saved.
  // Serialized: a new assignment must never arrive before its goal.
  const save = useRef<(options: { signal?: AbortSignal; keepalive?: boolean; isCancelled?: () => boolean }) => void>(() => {});
  save.current = ({ signal, keepalive, isCancelled = () => false }) => {
    if (!storageLoaded || !serverHydrated) return;
    saveQueue.current = saveQueue.current
      .catch(() => {})
      .then(async () => {
        if (isCancelled() || activeScope.current !== storageScope) return;
        const goalSnapshot = JSON.stringify(goals);
        const goalIds = new Set(goals.map((g) => g.id));
        const assignments = getPersistableDayAssignments(
          dayAssignments,
        ).filter((a) => goalIds.has(a.goalId));
        const assignmentSnapshot = JSON.stringify(assignments);
        try {
          if (goalSnapshot !== acknowledgedGoals.current) {
            const result = await fetchApi<{ revision: string }>(
              "/api/goals",
              {
                method: "PUT",
                headers: { "X-Sync-Revision": goalRevision.current! },
                body: JSON.stringify({ goals }),
                signal,
                keepalive,
              },
            );
            if (activeScope.current !== storageScope) return;
            goalRevision.current = result.revision;
            acknowledgedGoals.current = goalSnapshot;
            writeBaseline(storageScope, "goals", goalSnapshot);
            if (isCancelled()) return;
          }
          if (assignmentSnapshot !== acknowledgedAssignments.current) {
            const result = await fetchApi<{ revision: string }>(
              "/api/assignments",
              {
                method: "PUT",
                headers: { "X-Sync-Revision": assignmentRevision.current! },
                body: JSON.stringify({ assignments }),
                signal,
                keepalive,
              },
            );
            if (activeScope.current !== storageScope) return;
            assignmentRevision.current = result.revision;
            acknowledgedAssignments.current = assignmentSnapshot;
            writeBaseline(storageScope, "assignments", assignmentSnapshot);
            if (isCancelled()) return;
          }
          autoMerges.current = 0;
          if (!isCancelled()) setSyncError(null);
        } catch (err) {
          if (activeScope.current !== storageScope || isAbortError(err)) return;
          setHydratedScope(null);
          // Another device saved first. Load its copy and merge this device's changes into
          // it; the merge asks you to choose only when both changed the same record. One
          // automatic try at a time, so two devices can't keep refusing each other forever.
          if (isStaleCopyError(err) && autoMerges.current < 3) {
            autoMerges.current += 1;
            setRetryCount((n) => n + 1);
            return;
          }
          setSyncError("Changes could not be synced. Retry when connected.");
        }
      });
  };

  useEffect(() => {
    if (!storageLoaded || !serverHydrated) return;
    let cancelled = false;
    const controller = new AbortController();
    const t = setTimeout(() => {
      save.current({ signal: controller.signal, isCancelled: () => cancelled });
    }, 750);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [goals, dayAssignments, storageLoaded, serverHydrated, retryCount]);

  // When the tab is hidden (switching apps on a phone, closing the tab), send unsaved changes
  // now rather than after the usual delay. keepalive lets the request finish as the page goes.
  // Anything that still doesn't arrive stays in this browser and is merged on the next visit.
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState === "hidden") save.current({ keepalive: true });
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, []);

  useEffect(() => {
    const retry = () => setRetryCount((n) => n + 1);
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
    review: review?.scope === storageScope ? review.snapshot : null,
    resolve,
    retrySync: () => setRetryCount((n) => n + 1),
  };
}
