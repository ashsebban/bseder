import { after, NextResponse } from "next/server";
import { copyPlans } from "@/features/google-calendar/lib/google";
import { randomUUID, createHash } from "node:crypto";
import { validClientId, clientIdentity, indexClientIds } from "@/lib/scoped-client-id";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { isoToUtcDate, parseIsoDate } from "@/lib/date";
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

function revisionOf(rows: { id: string; updatedAt: Date }[]): string {
  return createHash("sha256").update(JSON.stringify(rows.map(r => [r.id, r.updatedAt.toISOString()]).sort((a,b) => a[0].localeCompare(b[0])))).digest("hex");
}

// ─── GET /api/goals ───────────────────────────────────────────────────────────
export const GET = withApiHandler(async () => {
  const { user: currentUser } = await requireAuth();
  const userId = currentUser.id;

  const records = await db.goal.findMany({
    where: { userId, deletedAt: null },
    include: GOAL_INCLUDE,
    orderBy: { createdAt: "asc" },
  });

  const byId = new Map(records.map(record => [record.id, clientIdentity(record)]));
  const goals = records.map(record => ({
    ...dbRecordToGoal({ ...record, assignments: record.assignments.filter(a => a.userId === userId) }),
    id: clientIdentity(record),
    parentGoalId: record.parentGoalId ? byId.get(record.parentGoalId) : undefined,
    milestones: record.milestones.length ? record.milestones.slice().sort((a, b) => a.sortOrder - b.sortOrder).map(m => ({
      id: clientIdentity(m), label: m.label, markerAmount: m.markerAmount ?? undefined,
      completedDate: m.completedAt?.toISOString().slice(0, 10), completedAt: m.completedAt?.toISOString(),
    })) : undefined,
  }));
  return NextResponse.json({ goals, revision: revisionOf(records) });
}, { label: "api/goals GET" });

// ─── PUT /api/goals ───────────────────────────────────────────────────────────
// Full replace: syncs all of the user's goals from the client snapshot.
export const PUT = withApiHandler(async (request: Request) => {
  const { user: currentUser } = await requireAuth();
  const raw = await readJsonBody(request);
  const expectedRevision = request.headers.get("X-Sync-Revision");

  const userId = currentUser.id;
  const goals: Goal[] | null = Array.isArray(raw)
    ? (raw as Goal[])
    : raw && typeof raw === "object" && Array.isArray((raw as { goals?: unknown }).goals)
    ? ((raw as { goals: Goal[] }).goals)
    : null;

  if (!Array.isArray(goals)) {
    throw new ApiRouteError("Invalid payload", 400);
  }

  if (goals.some((goal) => !goal || !validClientId(goal.id) || (goal.parentGoalId != null && !validClientId(goal.parentGoalId))
    || (goal.milestones !== undefined && (!Array.isArray(goal.milestones)
      || goal.milestones.some((milestone) => !milestone || !validClientId(milestone.id)))))) {
    throw new ApiRouteError("Invalid goal or milestone identifier", 400);
  }

  // Required fields, checked here so a malformed goal is refused (400) instead of failing in
  // the database (500).
  const CADENCES = ["daily", "weekly", "monthly", "yearly", "seasonal", "project", "one-time"];
  if (goals.some((goal) => typeof goal.title !== "string" || goal.title.length > 500
    || !CADENCES.includes(goal.cadence) || (goal.type !== "binary" && goal.type !== "quantified"))) {
    throw new ApiRouteError("Invalid goal", 400);
  }

  const incomingIds = new Set(goals.map((g) => g.id));
  if (incomingIds.size !== goals.length) {
    throw new ApiRouteError("Duplicate goal identifier", 400);
  }

  for (const goal of goals) {
    if ([goal.startDate, goal.endDate, goal.dueDate].some(d => d != null && (typeof d !== "string" || !parseIsoDate(d)))) throw new ApiRouteError("Invalid goal date", 400);
    const ids = (goal.milestones ?? []).map(m => m.id);
    if (new Set(ids).size !== ids.length) throw new ApiRouteError("Duplicate milestone identifier", 400);
    if ((goal.milestones ?? []).some(m => (m.completedAt != null && (typeof m.completedAt !== "string" || Number.isNaN(new Date(m.completedAt).getTime())))
      || (m.completedDate != null && (typeof m.completedDate !== "string" || !parseIsoDate(m.completedDate))))) {
      throw new ApiRouteError("Invalid milestone date", 400);
    }
    if (goal.parentGoalId && (!incomingIds.has(goal.parentGoalId) || goal.parentGoalId === goal.id)) {
      throw new ApiRouteError("Invalid parent goal", 409);
    }
  }

  const parents = new Map(goals.map(g => [g.id, g.parentGoalId]));
  const checked = new Set<string>();
  for (const goal of goals) {
    const chain = new Set<string>();
    let id: string | undefined = goal.id;
    while (id && !checked.has(id)) {
      if (chain.has(id)) throw new ApiRouteError("Circular parent goal", 409);
      chain.add(id);
      id = parents.get(id);
    }
    for (const member of chain) checked.add(member);
  }

  // Serialize snapshots for one account, and use only identities from that account.
  // New rows get server-generated primary keys; old rows retain theirs.
  const revision = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const before = await tx.goal.findMany({ where: { userId, deletedAt: null }, select: { id: true, updatedAt: true } });
    if (expectedRevision !== null && expectedRevision !== revisionOf(before)) throw new ApiRouteError("Sync conflict: server data changed", 409);
    const existing = indexClientIds(await tx.goal.findMany({
      where: { userId }, select: { id: true, clientId: true },
    }));
    const dbIds = new Map(goals.map(g => [g.id, existing.get(g.id)?.id ?? randomUUID()]));
    for (const clientGoal of goals) {
      const goal = { ...clientGoal, id: dbIds.get(clientGoal.id)!, parentGoalId: undefined };
      const data = { ...goalToDbCreate(goal, userId), clientId: clientGoal.id };
      await tx.goal.upsert({
        where: { id: goal.id, userId },
        create: data,
        update: {
          clientId: clientGoal.id,
          title: data.title,
          description: data.description,
          emoji: data.emoji,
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
          completedAt: data.completedAt,
          pausedAt: data.pausedAt,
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
      if (goal.milestones !== undefined) {
        const oldMilestones = indexClientIds(await tx.goalMilestone.findMany({ where: { goalId: goal.id }, select: { id: true, clientId: true } }));
        const retained = new Set(goal.milestones.map(m => m.id));
        const removed = [...oldMilestones.entries()].filter(([id]) => !retained.has(id)).map(([, m]) => m.id);
        await tx.goalMilestone.updateMany({ where: { goalId: goal.id, deletedAt: null, id: { in: removed } }, data: { deletedAt: new Date() } });
        for (const [sortOrder, milestone] of goal.milestones.entries()) {
          const milestoneDbId = oldMilestones.get(milestone.id)?.id ?? randomUUID();
          const completedAt = milestone.completedAt ? new Date(milestone.completedAt) : milestone.completedDate ? isoToUtcDate(milestone.completedDate) : null;
          await tx.goalMilestone.upsert({
            where: { id: milestoneDbId, goalId: goal.id },
            create: {
              id: milestoneDbId,
              clientId: milestone.id,
              goalId: goal.id,
              label: milestone.label,
              markerAmount: milestone.markerAmount ?? null,
              sortOrder,
              completedAt,
            },
            update: {
              clientId: milestone.id,
              label: milestone.label,
              markerAmount: milestone.markerAmount ?? null,
              sortOrder,
              completedAt,
              deletedAt: null,
            },
          });
        }
      }
    }
    // Parent links are written only after all referenced rows exist.
    for (const goal of goals) {
      await tx.goal.update({ where: { id: dbIds.get(goal.id)!, userId }, data: {
        parentGoalId: goal.parentGoalId ? dbIds.get(goal.parentGoalId)! : null,
      } });
    }
    await tx.goal.updateMany({
      where: { userId, deletedAt: null, id: { notIn: [...dbIds.values()] } },
      data: { deletedAt: new Date() },
    });
    return revisionOf(await tx.goal.findMany({ where: { userId, deletedAt: null }, select: { id: true, updatedAt: true } }));
  }, { maxWait: 10_000, timeout: 30_000 });

  after(() => copyPlans(userId));
  return NextResponse.json({ ok: true, revision });
}, { label: "api/goals PUT" });

export const POST = PUT;
