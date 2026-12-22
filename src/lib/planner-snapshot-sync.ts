import type { Goal } from "../features/goals/types/goal";
import { getPersistableDayAssignments, type DayAssignment } from "../features/planner/lib/day-assignment-store";
import { fetchApi } from "./api-client";
import { rememberServerSyncedRecords } from "./server-synced-records";

export interface PlannerSnapshot { goals: Goal[]; assignments: DayAssignment[] }
interface PendingSave {
  snapshot: PlannerSnapshot;
  signature: string;
  keepalive: boolean;
  waiters: Array<{ resolve: () => void; reject: (error: unknown) => void }>;
}
interface SyncState {
  acknowledgedSignature?: string;
  pending?: PendingSave;
  failed?: PlannerSnapshot;
  running?: Promise<void>;
}

function normalizeSnapshot(snapshot: PlannerSnapshot): PlannerSnapshot {
  const goalIds = new Set(snapshot.goals.map((goal) => goal.id));
  return {
    goals: snapshot.goals.map((goal) => goal.parentGoalId && !goalIds.has(goal.parentGoalId)
      ? { ...goal, parentGoalId: undefined } : goal),
    assignments: getPersistableDayAssignments(snapshot.assignments).filter((assignment) => goalIds.has(assignment.goalId)),
  };
}

// This module-level queue survives SPA navigation. Aborting fetch does not
// cancel its database transaction, so let each request finish before its successor.
export function createPlannerSnapshotWriter(send: (snapshot: PlannerSnapshot, keepalive: boolean, storageScope: string) => Promise<unknown>) {
  const states = new Map<string, SyncState>();
  function stateFor(scope: string): SyncState {
    let state = states.get(scope);
    if (!state) { state = {}; states.set(scope, state); }
    return state;
  }
  function enqueue(scope: string, snapshot: PlannerSnapshot, keepalive = false): Promise<void> {
    const state = stateFor(scope);
    const signature = JSON.stringify(normalizeSnapshot(snapshot));
    if (!state.running && !state.pending && signature === state.acknowledgedSignature) {
      state.failed = undefined;
      return Promise.resolve();
    }
    const captured = JSON.parse(signature) as PlannerSnapshot;
    const result = new Promise<void>((resolve, reject) => {
      state.pending = { snapshot: captured, signature, keepalive: keepalive || Boolean(state.pending?.keepalive),
        waiters: [...(state.pending?.waiters ?? []), { resolve, reject }] };
    });
    if (!state.running) {
      // Defer the drain so even a synchronous send failure cannot leave a
      // resolved promise installed as a permanently-running queue.
      state.running = Promise.resolve().then(async () => {
        while (state.pending) {
          const next = state.pending;
          state.pending = undefined;
          try {
            await send(next.snapshot, next.keepalive, scope);
            state.acknowledgedSignature = next.signature;
            state.failed = undefined;
            rememberServerSyncedRecords(scope, "goals", next.snapshot.goals);
            rememberServerSyncedRecords(scope, "assignments", next.snapshot.assignments);
            next.waiters.forEach((waiter) => waiter.resolve());
          } catch (error) {
            state.failed = next.snapshot;
            next.waiters.forEach((waiter) => waiter.reject(error));
          }
        }
        state.running = undefined;
      });
    }
    return result;
  }
  return {
    enqueue,
    recordServerSnapshot(scope: string, snapshot: PlannerSnapshot) {
      const state = stateFor(scope);
      if (!state.running && !state.pending && !state.failed) state.acknowledgedSignature = JSON.stringify(normalizeSnapshot(snapshot));
    },
    async waitForWrites(scope: string) {
      const state = stateFor(scope);
      await state.running;
      if (state.failed) await enqueue(scope, state.failed).catch(() => undefined);
    },
  };
}
const writer = createPlannerSnapshotWriter((snapshot, keepalive, expectedUserId) => fetchApi("/api/planner-sync", {
  method: "POST", body: JSON.stringify({ ...snapshot, expectedUserId }), keepalive,
}));
export const savePlannerSnapshot = writer.enqueue;
export const recordServerPlannerSnapshot = writer.recordServerSnapshot;
export const waitForPlannerSnapshotWrites = writer.waitForWrites;
