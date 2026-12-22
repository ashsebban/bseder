import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { withTransactionRetry } from "@/lib/transaction-retry";
import { parseGoalSnapshot } from "@/features/goals/lib/goal-api-validation";
import { syncGoalsSnapshot } from "@/features/goals/lib/sync-goals-snapshot";
import { parseAssignmentSnapshot } from "@/features/planner/lib/assignment-payload";
import { syncAssignmentsSnapshot } from "@/features/planner/lib/sync-assignments-snapshot";

// A final keepalive request can commit a new goal and its first assignment together.
export const POST = withApiHandler(async (request: Request) => {
  const { user } = await requireAuth();
  const raw = await readJsonBody(request);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ApiRouteError("Invalid planner snapshot", 400);
  const snapshot = raw as { goals?: unknown; assignments?: unknown; expectedUserId?: unknown };
  if (snapshot.expectedUserId !== undefined && snapshot.expectedUserId !== user.id) throw new ApiRouteError("Account changed. Reload before saving.", 409);
  if (!Array.isArray(snapshot.goals) || !Array.isArray(snapshot.assignments)) throw new ApiRouteError("Both goals and assignments are required", 400);
  const goals = parseGoalSnapshot(snapshot.goals);
  const assignments = parseAssignmentSnapshot(snapshot.assignments);
  if (!goals || !assignments.success) throw new ApiRouteError("Invalid planner snapshot", 400);
  await withTransactionRetry(() => db.$transaction(async tx => {
    await syncGoalsSnapshot(tx, user.id, goals);
    await syncAssignmentsSnapshot(tx, user.id, assignments.data);
  }, { maxWait: 10000, timeout: 30000 }), "api/planner-sync POST");
  return NextResponse.json({ ok: true });
}, { label: "api/planner-sync POST" });
