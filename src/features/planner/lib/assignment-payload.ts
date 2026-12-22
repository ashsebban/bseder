import { z } from "zod";
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number(value.slice(0, 4)) >= 1000 && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
});
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const string = (max: number) => z.string().max(max).nullish();
const integer = z.number().int().min(0).max(2_147_483_647).nullish();
const schema = z.object({
  id: z.string().min(1).max(191).refine(value => value.length <= 36 || value.startsWith("generated:")),
  goalId: z.string().min(1).max(36), date,
  occurrenceDate: date.nullish(), originalDate: date.nullish(), replacedAutoDate: date.nullish(),
  periodKey: string(20), targetAmount: integer, scheduledTime: clock.nullish(), durationMins: integer,
  completed: z.boolean(), completedAt: z.union([clock, z.string().datetime({ offset: true })]).nullish(),
  skipped: z.boolean().optional(), status: z.enum(["planned", "completed", "in_progress", "missed", "expired_forgiven", "skipped"]).optional(),
  materializedReason: z.enum(["user_completed", "user_partial", "user_scheduled", "user_rescheduled", "system_expired", "system_rollover"]).nullish(),
  sessionGroupId: string(191), location: string(10000), completedAfterWindow: z.boolean().optional(), note: string(1000), generated: z.boolean().optional(),
});
export function parseAssignmentSnapshot(items: unknown[]) {
  const real = items.filter(item => {
    if (!item || typeof item !== "object") return true;
    const a = item as Record<string, unknown>;
    if (typeof a.id !== "string") return true;
    if (a.id.startsWith("virtual:")) return false;
    const generated = a.generated === true || a.id.startsWith("generated:");
    const acted = a.completed === true || a.skipped === true || a.replacedAutoDate !== undefined || a.originalDate !== undefined || a.scheduledTime !== undefined || a.durationMins !== undefined || a.sessionGroupId !== undefined;
    return !generated || acted;
  });
  const parsed = z.array(schema).safeParse(real);
  if (!parsed.success) return parsed;
  if (new Set(parsed.data.map(a => a.id)).size !== parsed.data.length) return { success: false as const, error: new Error("Duplicate assignment ids") };
  return { success: true as const, data: parsed.data.map(a => ({
    id: a.id, goalId: a.goalId, date: a.date, occurrenceDate: a.occurrenceDate ?? null,
    originalDate: a.replacedAutoDate ?? a.originalDate ?? null, periodKey: a.periodKey ?? null,
    targetAmount: a.targetAmount ?? null, scheduledTime: a.scheduledTime ?? null, durationMins: a.durationMins ?? null,
    completed: a.completed, completedAt: a.completed ? a.completedAt ?? null : null,
    status: a.skipped ? "skipped" : a.completed ? "completed" : a.status ?? "planned",
    materializedReason: a.materializedReason ?? null, sessionGroupId: a.sessionGroupId ?? null,
    location: a.location ?? null, completedAfterWindow: a.completedAfterWindow ?? false, note: a.note ?? null,
  })) };
}
export type NormalizedAssignment = Extract<ReturnType<typeof parseAssignmentSnapshot>, { success: true }>["data"][number];
