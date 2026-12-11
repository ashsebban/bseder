import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { isoToUtcDate } from "@/lib/date";
import type { Goal } from "@/features/goals/types/goal";
import {
  goalToDbCreate,
  dbRecordToGoal,
  activeDayIndices,
  individualExclusionKeys,
} from "@/features/goals/lib/goal-db-transform";

// ─── What we join when loading goals ─────────────────────────────────────────
// Goals are now pure rules — no completion state here.
// Completion state lives in Assignment rows, fetched separately by the planner.
const GOAL_INCLUDE = {
  activeDays: true,
  exclusions: true,
  milestones: { where: { deletedAt: null as null } },
  assignments: { where: { completed: true, deletedAt: null as null } },
} as const;

// ─── GET /api/goals ───────────────────────────────────────────────────────────
export const GET = withApiHandler(async () => {
  const { user: currentUser } = await requireAuth();
  const userId = currentUser.id;

  const records = await db.goal.findMany({
    where: { userId, deletedAt: null },
    include: GOAL_INCLUDE,
    orderBy: { createdAt: "asc" },
  });

  const goals = records.map(dbRecordToGoal);
  return NextResponse.json({ goals });
}, { label: "api/goals GET" });

// ─── PUT /api/goals ───────────────────────────────────────────────────────────
// Full replace: syncs all of the user's goals from the client snapshot.
export const PUT = withApiHandler(async (request: Request) => {
  const { user: currentUser } = await requireAuth();
  const raw = await readJsonBody(request);

  const userId = currentUser.id;
  const goals: Goal[] | null = Array.isArray(raw)
    ? (raw as Goal[])
    : raw && typeof raw === "object" && Array.isArray((raw as { goals?: unknown }).goals)
    ? ((raw as { goals: Goal[] }).goals)
    : null;

  if (!Array.isArray(goals)) {
    throw new ApiRouteError("Invalid payload", 400);
  }

  if (goals.some((goal) => !goal || typeof goal.id !== "string" || !goal.id.trim()
    || (goal.milestones !== undefined && (!Array.isArray(goal.milestones)
      || goal.milestones.some((milestone) => !milestone || typeof milestone.id !== "string" || !milestone.id.trim()))))) {
    throw new ApiRouteError("Invalid goal or milestone identifier", 400);
  }

  const incomingIds = new Set(goals.map((g) => g.id));
  if (incomingIds.size !== goals.length) {
    throw new ApiRouteError("Duplicate goal identifier", 400);
  }

  // Reject conflicting ownership before any snapshot writes, including deletions.
  const foreignGoal = await db.goal.findFirst({
    where: { id: { in: [...incomingIds] }, userId: { not: userId } },
    select: { id: true },
  });
  if (foreignGoal) throw new ApiRouteError("Goal identifier conflict", 409);

  for (const goal of goals) {
    const milestoneIds = (goal.milestones ?? []).map((milestone) => milestone.id);
    if (new Set(milestoneIds).size !== milestoneIds.length) {
      throw new ApiRouteError("Duplicate milestone identifier", 400);
    }
    if (milestoneIds.length > 0 && await db.goalMilestone.findFirst({
      where: { id: { in: milestoneIds }, goalId: { not: goal.id } },
      select: { id: true },
    })) {
      throw new ApiRouteError("Milestone identifier conflict", 409);
    }
    if (goal.parentGoalId && await db.goal.findFirst({
      where: { id: goal.parentGoalId, userId: { not: userId } },
      select: { id: true },
    })) {
      throw new ApiRouteError("Parent goal identifier conflict", 409);
    }
  }

  // Process each goal in its own short transaction to avoid long-lived lock timeouts
  for (const goal of goals) {
    const data = goalToDbCreate(goal, userId);

    await db.$transaction(async (tx) => {
      // Enforce ownership at the write boundary too; preflight checks alone
      // cannot protect against a concurrent request claiming the same ID.
      if (data.parentGoalId && !(await tx.goal.findFirst({
        where: { id: data.parentGoalId, userId },
        select: { id: true },
      }))) {
        throw new ApiRouteError("Invalid parent goal", 409);
      }
      await tx.goal.upsert({
        where: { id: goal.id, userId },
        create: data,
        update: {
          title: data.title,
          cadence: data.cadence,
          status: data.status,
          measure: data.measure,
          source: data.source,
          presetId: data.presetId,
          dayModel: data.dayModel,
          target: data.target,
          targetUnit: data.targetUnit,
          totalTarget: data.totalTarget,
          failureMode: data.failureMode,
          carryover: data.carryover,
          noGettingAhead: data.noGettingAhead,
          startsAt: data.startsAt,
          expiresAt: data.expiresAt,
          preferredMonthDay: data.preferredMonthDay,
          lockInDays: data.lockInDays,
          startDate: data.startDate,
          endDate: data.endDate,
          dueDate: data.dueDate,
          endAfterPeriods: data.endAfterPeriods,
          programKey: data.programKey,
          deletedAt: null,
        },
      });

      // ── Active days ──────────────────────────────────────────────────────
      await tx.goalActiveDay.deleteMany({ where: { goalId: goal.id } });
      const dayIndices = activeDayIndices(goal);
      if (dayIndices.length > 0) {
        await tx.goalActiveDay.createMany({
          data: dayIndices.map((dayOfWeek) => ({ goalId: goal.id, dayOfWeek })),
        });
      }

      // ── Exclusions ───────────────────────────────────────────────────────
      await tx.goalExclusion.deleteMany({ where: { goalId: goal.id } });
      const exclusionKeys = individualExclusionKeys(goal);
      if (exclusionKeys.length > 0) {
        await tx.goalExclusion.createMany({
          data: exclusionKeys.map((holidayKey) => ({ goalId: goal.id, holidayKey })),
        });
      }

      // ── Milestones ───────────────────────────────────────────────────────
      if (goal.milestones && goal.milestones.length > 0) {
        for (const [sortOrder, milestone] of goal.milestones.entries()) {
          const completedAt = milestone.completedAt ? new Date(milestone.completedAt) : null;
          await tx.goalMilestone.upsert({
            where: { id: milestone.id, goalId: goal.id },
            create: {
              id: milestone.id,
              goalId: goal.id,
              label: milestone.label,
              markerAmount: milestone.markerAmount ?? null,
              sortOrder,
              completedAt,
            },
            update: {
              label: milestone.label,
              markerAmount: milestone.markerAmount ?? null,
              sortOrder,
              completedAt,
              deletedAt: null,
            },
          });
        }
      }
    }, { maxWait: 5_000, timeout: 15_000 });
  }

  // Never delete omitted goals before the incoming writes have succeeded.
  // Full snapshot conflicts still require a revision-aware sync protocol.
  await db.goal.updateMany({
    where: { userId, deletedAt: null, id: { notIn: [...incomingIds] } },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}, { label: "api/goals PUT" });

export const POST = PUT;
