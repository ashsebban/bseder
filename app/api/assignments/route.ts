import { readFromCalendar, topUp } from "@/features/chavrusas/server/chavrusas";
import { completionReason } from "@/features/calendar/lib/completion-log";
import { after, NextResponse } from "next/server";
import { copyPlans } from "@/features/google-calendar/lib/google";
import { randomUUID, createHash } from "node:crypto";
import { validClientId, clientIdentity, indexClientIds } from "@/lib/scoped-client-id";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { isoAndHHMMToUtcDateTime, isoToUtcDate, parseIsoDate } from "@/lib/date";
import type { Assignment } from "@/features/goals/types/goal";
import { dbRecordToDayAssignment } from "@/features/goals/lib/goal-db-transform";
import { isScheduleTime } from "@/features/calendar/lib/schedule-rules";
import { planAssignmentRows } from "@/features/goals/lib/assignment-row-plan";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE_RE.test(value) && parseIsoDate(value) !== null;
}

function toSafeHHMM(value: unknown): string | null {
  return isScheduleTime(value) ? value : null;
}

function toSafeInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.trunc(value);
}

// Fetch only assignments that represent real user actions (planned, completed,
// rescheduled, etc.). Virtual "pending" assignments are computed client-side
// by getDayInstances() and never persisted.
const PERSISTED_ASSIGNMENT_WHERE: Prisma.AssignmentWhereInput = {
  OR: [
    { completed: true },
    { status: { not: "planned" } },
    { targetAmount: { not: null } },
    { scheduledTime: { not: null } },
    { durationMins: { not: null } },
    { periodKey: { not: null } },
    { occurrenceDate: { not: null } },
    { originalDate: { not: null } },
    // A one-off task with no time has nothing but its day. Leaving it out lost the task on the next visit.
    { goal: { cadence: "one-time" } },
  ],
};

const MAX_TRANSACTION_ATTEMPTS = 4;

function isRetryableTransactionError(error: unknown): boolean {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    (error.code === "P2034" || error.code === "P2028")
  ) {
    return true;
  }
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes("write conflict") ||
    message.includes("deadlock") ||
    message.includes("transaction already closed") ||
    message.includes("transaction not found") ||
    message.includes("expired transaction")
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Normalise and sanitise client-side assignment payloads ───────────────────
// Strips ephemeral/invalid entries before they touch the database.
type NormalizedAssignment = {
  id: string;
  goalId: string;
  date: string;
  occurrenceDate: string | null;
  periodKey: string | null;
  targetAmount: number | null;
  scheduledTime: string | null;
  durationMins: number | null;
  completed: boolean;
  completedAt: string | null;
  loggedDate: string | null;
  status: string;
  materializedReason: string | null;
  originalDate: string | null;
  note: string | null;
  location: string | null;
};

function normalizeAssignments(assignments: unknown[]): NormalizedAssignment[] {
  const byId = new Map<string, NormalizedAssignment>();

  for (const item of assignments) {
    if (!item || typeof item !== "object") throw new ApiRouteError("Invalid assignment entry", 400);
    const a = item as Partial<Assignment> & { location?: unknown; skipped?: boolean; markedMissed?: boolean; loggedDate?: string; completedAfterWindow?: boolean; replacedAutoDate?: string };

    // Skip generated virtual assignments — they have no id or have "virtual:" prefix
    if (!validClientId(a.id)) throw new ApiRouteError("Invalid assignment identifier", 400);
    if (a.id.startsWith("virtual:") || a.id.startsWith("generated:")) continue;
    if (!validClientId(a.goalId) || !isIsoDate(a.date)) throw new ApiRouteError("Invalid assignment", 400);
    if (byId.has(a.id)) throw new ApiRouteError("Duplicate assignment identifier", 400);

    const skipped = a.skipped === true || a.status === "skipped";
    const completed = !skipped && a.completed === true;

    const loggedDate = completed && !a.scheduledTime && isIsoDate(a.loggedDate) ? a.loggedDate : null;
    byId.set(a.id, {
      loggedDate,
      id: a.id,
      goalId: a.goalId,
      date: a.date,
      occurrenceDate: isIsoDate(a.occurrenceDate) ? a.occurrenceDate : null,
      periodKey: typeof a.periodKey === "string" ? a.periodKey.slice(0, 20) : null,
      targetAmount: toSafeInt(a.targetAmount),
      scheduledTime: toSafeHHMM(a.scheduledTime),
      durationMins: toSafeInt(a.durationMins),
      completed,
      completedAt: completed ? toSafeHHMM(a.completedAt) : null,
      status: skipped ? "skipped" : completed ? "completed" : a.markedMissed === true ? "missed" : "planned",
      materializedReason: loggedDate ? completionReason(loggedDate, toSafeHHMM(a.completedAt), a.completedAfterWindow === true) : typeof a.materializedReason === "string" ? a.materializedReason : null,
      originalDate: isIsoDate(a.replacedAutoDate) ? a.replacedAutoDate : isIsoDate(a.originalDate) ? a.originalDate : null,
      note: typeof a.note === "string" ? a.note.slice(0, 1000) : null,
      location: typeof a.location === "string" && a.location.trim() ? a.location.trim().slice(0, 300) : null,
    });
  }

  return [...byId.values()];
}

function revisionOf(rows: { id: string; updatedAt: Date }[]): string {
  return createHash("sha256").update(JSON.stringify(rows.map(r => [r.id, r.updatedAt.toISOString()]).sort((a,b) => a[0].localeCompare(b[0])))).digest("hex");
}

// ─── GET /api/assignments ─────────────────────────────────────────────────────
export const GET = withApiHandler(async () => {
  const { user: currentUser } = await requireAuth();
  const userId = currentUser.id;
  await topUp(userId);

  const { records, revision } = await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const records = await tx.assignment.findMany({
    where: { userId, deletedAt: null, goal: { userId, deletedAt: null }, ...PERSISTED_ASSIGNMENT_WHERE },
    include: { goal: { select: { id: true, clientId: true } } },
    orderBy: { date: "asc" },
  });

    const revision = revisionOf(await tx.assignment.findMany({ where: { userId, deletedAt: null, ...PERSISTED_ASSIGNMENT_WHERE }, select: { id: true, updatedAt: true } }));
    return { records, revision };
  });

  const assignments = records.map(record => ({ ...dbRecordToDayAssignment(record), id: clientIdentity(record), goalId: clientIdentity(record.goal) }));

  return NextResponse.json({ assignments, revision });
}, { label: "api/assignments GET" });

// ─── PUT /api/assignments ─────────────────────────────────────────────────────
// Full replace: syncs all of the user's persisted assignments from client.
export const PUT = withApiHandler(async (request: Request) => {
  const { user: currentUser } = await requireAuth();
  const raw = await readJsonBody(request);
  const expectedRevision = request.headers.get("X-Sync-Revision");

  const userId = currentUser.id;
  const rawAssignments: unknown[] | null = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { assignments?: unknown }).assignments)
    ? ((raw as { assignments: unknown[] }).assignments)
    : null;

  if (!Array.isArray(rawAssignments)) {
    throw new ApiRouteError("Invalid payload", 400);
  }

  const assignments = normalizeAssignments(rawAssignments)
    .sort((a, b) => a.id.localeCompare(b.id));
  const syncAssignments = () => db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const before = await tx.assignment.findMany({ where: { userId, deletedAt: null, ...PERSISTED_ASSIGNMENT_WHERE }, select: { id: true, updatedAt: true } });
    if (expectedRevision !== null && expectedRevision !== revisionOf(before)) throw new ApiRouteError("Sync conflict: server data changed", 409);
    const ownGoals = indexClientIds(await tx.goal.findMany({
      where: { userId, deletedAt: null }, select: { id: true, clientId: true },
    }));
    const stored = (await tx.assignment.findMany({
      where: { userId }, select: { id: true, clientId: true, goalId: true, date: true },
    })).map(row => ({ ...row, date: row.date.toISOString().slice(0, 10) }));
    const resolved = assignments.map(a => {
      const goal = ownGoals.get(a.goalId);
      if (!goal) throw new ApiRouteError("Unknown goal in assignment snapshot", 409);
      return { a, goal };
    });
    // A new id for a day that has a free row (usually a deleted one) reuses it.
    const plan = planAssignmentRows(resolved.map(({ a, goal }) => ({ id: a.id, goalId: goal.id, date: a.date })), stored, randomUUID);
    if (!plan.ok) throw new ApiRouteError(plan.reason, 409);
    const incomingDbIds: string[] = [];
    for (const { a, goal } of resolved) {
      const id = plan.rowIds.get(a.id)!;
      const values = {
        clientId: a.id,
        date: isoToUtcDate(a.date),
        occurrenceDate: a.occurrenceDate ? isoToUtcDate(a.occurrenceDate) : null,
        periodKey: a.periodKey,
        targetAmount: a.targetAmount,
        scheduledTime: a.scheduledTime,
        durationMins: a.durationMins,
        completed: a.completed,
        completedAt: a.completed && a.completedAt ? isoAndHHMMToUtcDateTime(a.loggedDate ?? a.date, a.completedAt) : null,
        status: a.status,
        materializedReason: a.materializedReason,
        originalDate: a.originalDate ? isoToUtcDate(a.originalDate) : null,
        note: a.note,
        location: a.location,
        deletedAt: null,
      };
      await tx.assignment.upsert({
        where: { id, userId, goalId: goal.id },
        create: { id, userId, goalId: goal.id, ...values },
        update: values,
      });
      incomingDbIds.push(id);
    }
    // Any failed write rolls the entire snapshot back; never silently discard rows.
    await tx.assignment.updateMany({
      where: { userId, deletedAt: null, goal: { userId, deletedAt: null }, ...PERSISTED_ASSIGNMENT_WHERE, id: { notIn: incomingDbIds } },
      data: { deletedAt: new Date() },
    });
    return revisionOf(await tx.assignment.findMany({ where: { userId, deletedAt: null, ...PERSISTED_ASSIGNMENT_WHERE }, select: { id: true, updatedAt: true } }));
  }, { maxWait: 10_000, timeout: 30_000 });

  let revision: string | undefined;
  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt += 1) {
    try {
      revision = await syncAssignments();
      break;
    } catch (error) {
      if (attempt === MAX_TRANSACTION_ATTEMPTS || !isRetryableTransactionError(error)) {
        throw error;
      }
      const backoffMs = 75 * attempt + Math.floor(Math.random() * 125);
      console.warn(
        `[api/assignments PUT] retrying (attempt ${attempt}/${MAX_TRANSACTION_ATTEMPTS})`,
        error,
      );
      await delay(backoffMs);
    }
  }

  // A chavrusa session ticked here is ticked for the other person too.
  const others = await readFromCalendar(userId).catch(error => { console.error("[chavrusas] reading the calendar failed", error); return []; });
  after(async () => { for (const id of [userId, ...others]) await copyPlans(id); });
  return NextResponse.json({ ok: true, revision });
}, { label: "api/assignments PUT" });

export const POST = PUT;
