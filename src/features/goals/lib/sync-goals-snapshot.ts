import type { Prisma } from "@prisma/client";
import { ApiRouteError } from "../../../lib/api-route";
import { isoToUtcDate } from "../../../lib/date";
import type { Goal } from "../types/goal";
import { goalToDbCreate, activeDayIndices, individualExclusionKeys } from "./goal-db-transform";
import { resolveGoalDbIds } from "./goal-api-ids";

/** Validate before invoking this service inside one database transaction. */
export async function syncGoalsSnapshot(tx: Prisma.TransactionClient, userId: string, goals: Goal[]) {
  const ids = await resolveGoalDbIds(tx, userId, goals.map(goal => goal.id));
  const incomingIds = [...ids.values()];
  const existing = await tx.goal.findMany({ where: { id: { in: incomingIds } }, select: { userId: true } });
  if (existing.some(goal => goal.userId !== userId)) throw new ApiRouteError("Goal is not available for this account", 403);
  const milestoneOwners = new Map(goals.flatMap(goal => (goal.milestones ?? []).map(m => [m.id, ids.get(goal.id)!] as const)));
  const existingMilestones = await tx.goalMilestone.findMany({ where: { id: { in: [...milestoneOwners.keys()] } }, select: { id: true, goalId: true } });
  if (existingMilestones.some(m => m.goalId !== milestoneOwners.get(m.id))) throw new ApiRouteError("Milestone is not available for this goal", 403);

  const byId = new Map(goals.map(goal => [goal.id, goal]));
  const ordered: Goal[] = [];
  const visited = new Set<string>();
  function visit(goal: Goal) {
    if (visited.has(goal.id)) return;
    if (goal.parentGoalId) visit(byId.get(goal.parentGoalId)!);
    visited.add(goal.id); ordered.push(goal);
  }
  goals.forEach(visit);
  for (const goal of ordered) {
    const goalId = ids.get(goal.id)!;
    const data = { ...goalToDbCreate(goal, userId), id: goalId, parentGoalId: goal.parentGoalId ? ids.get(goal.parentGoalId)! : null, deletedAt: null };
    const { id: _id, userId: _userId, ...editable } = data;
    await tx.goal.upsert({ where: { id: goalId, userId }, create: data, update: editable });
    await tx.goalActiveDay.deleteMany({ where: { goalId } });
    const days = activeDayIndices(goal);
    if (days.length) await tx.goalActiveDay.createMany({ data: days.map(dayOfWeek => ({ goalId, dayOfWeek })) });
    await tx.goalExclusion.deleteMany({ where: { goalId } });
    const exclusions = individualExclusionKeys(goal);
    if (exclusions.length) await tx.goalExclusion.createMany({ data: exclusions.map(holidayKey => ({ goalId, holidayKey })) });
    const milestones = goal.milestones ?? [];
    await tx.goalMilestone.updateMany({ where: { goalId, deletedAt: null, id: { notIn: milestones.map(m => m.id) } }, data: { deletedAt: new Date() } });
    for (const [sortOrder, milestone] of milestones.entries()) {
      const values = {
        label: milestone.label, markerAmount: milestone.markerAmount ?? null, sortOrder, deletedAt: null,
        completedAt: milestone.completedAt ? new Date(milestone.completedAt) : milestone.completedDate ? isoToUtcDate(milestone.completedDate) : null,
      };
      await tx.goalMilestone.upsert({ where: { id: milestone.id, goalId }, create: { id: milestone.id, goalId, ...values }, update: values });
    }
  }
  await tx.goal.updateMany({ where: { userId, deletedAt: null, id: { notIn: incomingIds } }, data: { deletedAt: new Date() } });
}
