import type { Prisma } from "@prisma/client";
import { ApiRouteError } from "../../../lib/api-route";
import { isoAndHHMMToUtcDateTime, isoToUtcDate } from "../../../lib/date";
import { resolveGoalDbIds } from "../../goals/lib/goal-api-ids";
import { apiAssignmentIdToDb } from "./assignment-api-ids";
import type { NormalizedAssignment } from "./assignment-payload";

export async function syncAssignmentsSnapshot(tx: Prisma.TransactionClient, userId: string, assignments: NormalizedAssignment[]) {
  const ids = assignments.map(a => apiAssignmentIdToDb(a.id, userId));
  if (new Set(ids).size !== ids.length) throw new ApiRouteError("Duplicate assignment ids", 400);
  const goalMap = await resolveGoalDbIds(tx, userId, [...new Set(assignments.map(a => a.goalId))]);
  const goalIds = [...new Set(goalMap.values())];
  const [goals, existing] = await Promise.all([
    tx.goal.findMany({ where: { id: { in: goalIds }, userId, deletedAt: null }, select: { id: true } }),
    tx.assignment.findMany({ where: { id: { in: ids } }, select: { userId: true } }),
  ]);
  if (goals.length !== goalIds.length) throw new ApiRouteError("Assignment goal not found", 400);
  if (existing.some(a => a.userId !== userId)) throw new ApiRouteError("Assignment ownership mismatch", 403);
  await tx.assignment.updateMany({ where: { userId, deletedAt: null, id: { notIn: ids } }, data: { deletedAt: new Date() } });
  for (const a of assignments) {
    const data = {
      clientId: a.id.startsWith("generated:") ? a.id : null, goalId: goalMap.get(a.goalId)!,
      date: isoToUtcDate(a.date), occurrenceDate: a.occurrenceDate ? isoToUtcDate(a.occurrenceDate) : null,
      originalDate: a.originalDate ? isoToUtcDate(a.originalDate) : null, periodKey: a.periodKey,
      targetAmount: a.targetAmount, scheduledTime: a.scheduledTime, durationMins: a.durationMins,
      completed: a.completed, completedAt: !a.completedAt ? null : a.completedAt.includes("T") ? new Date(a.completedAt) : isoAndHHMMToUtcDateTime(a.date, a.completedAt),
      status: a.status, materializedReason: a.materializedReason, sessionGroupId: a.sessionGroupId,
      location: a.location, completedAfterWindow: a.completedAfterWindow, note: a.note, deletedAt: null,
    };
    const id = apiAssignmentIdToDb(a.id, userId);
    await tx.assignment.upsert({ where: { id, userId }, create: { id, userId, ...data }, update: data });
  }
}
