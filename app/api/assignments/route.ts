import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { withTransactionRetry } from "@/lib/transaction-retry";
import { dbRecordToDayAssignment } from "@/features/goals/lib/goal-db-transform";
import { apiGoalIdFromDb } from "@/features/goals/lib/goal-api-ids";
import { parseAssignmentSnapshot } from "@/features/planner/lib/assignment-payload";
import { syncAssignmentsSnapshot } from "@/features/planner/lib/sync-assignments-snapshot";

export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  const records = await db.assignment.findMany({
    where: { userId: user.id, deletedAt: null, goal: { userId: user.id, deletedAt: null } },
    include: { goal: { select: { dueDate: true } } }, orderBy: { date: "asc" },
  });
  return NextResponse.json({ assignments: records.map(record => ({
    ...dbRecordToDayAssignment(record), goalId: apiGoalIdFromDb(record.goalId, user.id, record.goal.dueDate),
  })) });
}, { label: "api/assignments GET" });

export const PUT = withApiHandler(async (request: Request) => {
  const { user } = await requireAuth();
  const raw = await readJsonBody(request);
  const items = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? (raw as { assignments?: unknown }).assignments : null;
  if (!Array.isArray(items)) throw new ApiRouteError("Invalid assignment snapshot", 400);
  const parsed = parseAssignmentSnapshot(items);
  if (!parsed.success) throw new ApiRouteError("Invalid assignment snapshot", 400);
  await withTransactionRetry(() => db.$transaction(tx => syncAssignmentsSnapshot(tx, user.id, parsed.data), { maxWait: 10000, timeout: 30000 }), "api/assignments PUT");
  return NextResponse.json({ ok: true });
}, { label: "api/assignments PUT" });
export const POST = PUT;
