import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { GOALS_STORAGE_UPDATED_EVENT, loadGoals, saveGoals, type GoalsStorageUpdatedDetail } from "@/features/goals/lib/goal-store";
import { DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT, loadDayAssignments, saveDayAssignments, type DayAssignmentsStorageUpdatedDetail, type DayAssignment } from "@/features/planner/lib/day-assignment-store";
import { fetchApi } from "@/lib/api-client";
import { savePlannerSnapshot, waitForPlannerSnapshotWrites, recordServerPlannerSnapshot } from "@/lib/planner-snapshot-sync";
import { loadServerSyncedRecordIds, rememberServerSyncedRecords } from "@/lib/server-synced-records";
import type { Goal } from "@/features/goals/types/goal";

export function useGoalsSync(storageScope: string) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [dayAssignments, setDayAssignments] = useState<DayAssignment[]>([]);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [serverHydrated, setServerHydrated] = useState(false);
  const goalsRef = useRef<Goal[]>([]);
  const assignmentsRef = useRef<DayAssignment[]>([]);
  const storageLoadedRef = useRef(false);
  const serverHydratedRef = useRef(false);
  useLayoutEffect(() => { goalsRef.current = goals; assignmentsRef.current = dayAssignments; storageLoadedRef.current = storageLoaded; serverHydratedRef.current = serverHydrated; });

  useEffect(() => {
    setGoals(storageScope ? loadGoals(storageScope) : []);
    setDayAssignments(storageScope ? loadDayAssignments(storageScope) : []);
    setStorageLoaded(Boolean(storageScope));
    setServerHydrated(false);
  }, [storageScope]);
  useEffect(() => { if (storageLoaded && storageScope) saveGoals(storageScope, goals); }, [goals, storageLoaded, storageScope]);
  useEffect(() => { if (storageLoaded && storageScope) saveDayAssignments(storageScope, dayAssignments); }, [dayAssignments, storageLoaded, storageScope]);

  useEffect(() => {
    if (!storageScope) return;
    function onGoals(event: Event) {
      const detail = (event as CustomEvent<GoalsStorageUpdatedDetail>).detail;
      if (detail?.storageScope === storageScope && JSON.stringify(detail.goals) !== JSON.stringify(goalsRef.current)) setGoals(detail.goals);
    }
    function onAssignments(event: Event) {
      const detail = (event as CustomEvent<DayAssignmentsStorageUpdatedDetail>).detail;
      if (detail?.storageScope === storageScope && JSON.stringify(detail.assignments) !== JSON.stringify(assignmentsRef.current)) setDayAssignments(detail.assignments);
    }
    window.addEventListener(GOALS_STORAGE_UPDATED_EVENT, onGoals);
    window.addEventListener(DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT, onAssignments);
    return () => { window.removeEventListener(GOALS_STORAGE_UPDATED_EVENT, onGoals); window.removeEventListener(DAY_ASSIGNMENTS_STORAGE_UPDATED_EVENT, onAssignments); };
  }, [storageScope]);

  useEffect(() => {
    if (!storageLoaded || !storageScope) return;
    let cancelled = false;
    (async () => {
      await waitForPlannerSnapshotWrites(storageScope);
      if (cancelled) return;
      const [g, a] = await Promise.allSettled([
        fetchApi<{ goals: Goal[] }>("/api/goals"), fetchApi<{ assignments: DayAssignment[] }>("/api/assignments"),
      ]);
      if (cancelled) return;
      if (g.status !== "fulfilled" || !Array.isArray(g.value.goals) || a.status !== "fulfilled" || !Array.isArray(a.value.assignments)) {
        console.error("[goals-workspace] initial planner read failed; saving remains disabled");
        return;
      }
      const knownGoals = loadServerSyncedRecordIds(storageScope, "goals");
      const knownAssignments = loadServerSyncedRecordIds(storageScope, "assignments");
      const goalIds = new Set(g.value.goals.map((item) => item.id));
      const assignmentIds = new Set(a.value.assignments.map((item) => item.id));
      setGoals((current) => [...current.filter((item) => !goalIds.has(item.id) && !knownGoals.has(item.id)), ...g.value.goals]);
      setDayAssignments((current) => [...current.filter((item) => !assignmentIds.has(item.id) && !knownAssignments.has(item.id)), ...a.value.assignments]);
      rememberServerSyncedRecords(storageScope, "goals", g.value.goals);
      rememberServerSyncedRecords(storageScope, "assignments", a.value.assignments);
      recordServerPlannerSnapshot(storageScope, { goals: g.value.goals, assignments: a.value.assignments });
      setServerHydrated(true);
    })();
    return () => { cancelled = true; };
  }, [storageLoaded, storageScope]);

  useEffect(() => {
    if (!storageLoaded || !serverHydrated || !storageScope) return;
    const timer = setTimeout(() => {
      savePlannerSnapshot(storageScope, { goals, assignments: dayAssignments }).catch((error) => console.error("[goals-workspace] save failed", error));
    }, 2000);
    return () => clearTimeout(timer);
  }, [goals, dayAssignments, storageLoaded, serverHydrated, storageScope]);

  useEffect(() => {
    function flush() {
      if (!storageLoadedRef.current || !serverHydratedRef.current || !storageScope) return;
      savePlannerSnapshot(storageScope, { goals: goalsRef.current, assignments: assignmentsRef.current }, true).catch((error) => console.error("[goals-workspace] flush failed", error));
    }
    function onVisibility() { if (document.visibilityState === "hidden") flush(); }
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => { document.removeEventListener("visibilitychange", onVisibility); window.removeEventListener("pagehide", flush); flush(); };
  }, [storageScope]);

  return { goals, setGoals, dayAssignments, setDayAssignments, storageLoaded, serverHydrated };
}
