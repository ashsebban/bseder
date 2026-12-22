import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { withTransactionRetry } from "@/lib/transaction-retry";
import { dbRecordToGoal } from "@/features/goals/lib/goal-db-transform";
import { apiGoalIdFromDb } from "@/features/goals/lib/goal-api-ids";
import { parseGoalSnapshot } from "@/features/goals/lib/goal-api-validation";
import { syncGoalsSnapshot } from "@/features/goals/lib/sync-goals-snapshot";

export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  const records = await db.goal.findMany({
    where: { userId: user.id, deletedAt: null },
    include: { activeDays: true, exclusions: true, milestones: { where: { deletedAt: null } }, assignments: { where: { completed: true, deletedAt: null } } },
    orderBy: { createdAt: "asc" },
  });
  const aliases = new Map(records.map(record => [record.id, apiGoalIdFromDb(record.id, user.id, record.dueDate)]));
  return NextResponse.json({ goals: records.map(record => ({
    ...dbRecordToGoal(record), id: aliases.get(record.id)!,
    parentGoalId: record.parentGoalId ? aliases.get(record.parentGoalId) ?? record.parentGoalId : undefined,
  })) });
}, { label: "api/goals GET" });

export const PUT = withApiHandler(async (request: Request) => {
  const { user } = await requireAuth();
  const goals = parseGoalSnapshot(await readJsonBody(request));
  if (!goals) throw new ApiRouteError("Invalid goal snapshot", 400);
  await withTransactionRetry(() => db.$transaction(tx => syncGoalsSnapshot(tx, user.id, goals), { maxWait: 10000, timeout: 30000 }), "api/goals PUT");
  return NextResponse.json({ ok: true });
}, { label: "api/goals PUT" });
export const POST = PUT;
