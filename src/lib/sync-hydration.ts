/** Full-replacement writes are unsafe until both server snapshots have loaded. */
export function isCompleteSyncSnapshot(
  goals: PromiseSettledResult<{ goals: unknown }>,
  assignments: PromiseSettledResult<{ assignments: unknown }>,
): boolean {
  return goals.status === "fulfilled" && Array.isArray(goals.value?.goals)
    && assignments.status === "fulfilled" && Array.isArray(assignments.value?.assignments);
}
