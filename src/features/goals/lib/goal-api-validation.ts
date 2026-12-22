import { z } from "zod";
import type { Goal } from "../types/goal";
import { parseIsoDate } from "../../../lib/date";

const id = z.string().min(1).max(36);
const integer = z.number().int().min(0).max(2_147_483_647);
const date = z.string().refine(value => value >= "1000-01-01" && parseIsoDate(value) !== null);
const timestamp = z.string().datetime({ offset: true });
const milestone = z.object({
  id, label: z.string().max(500), markerAmount: integer.optional(),
  completedAt: timestamp.optional(), completedDate: date.optional(),
}).passthrough();
const schema = z.object({
  id, parentGoalId: id.optional(), title: z.string().min(1).max(500).refine(value => value.trim().length > 0),
  description: z.string().optional(), emoji: z.string().refine(value => [...value].length <= 8).optional(),
  cadence: z.enum(["daily", "weekly", "monthly", "yearly", "seasonal", "project", "one-time"]),
  status: z.enum(["ongoing", "paused", "done", "archived", "killed"]),
  type: z.enum(["binary", "quantified"]).optional(), measure: z.enum(["binary", "numeric"]).optional(),
  source: z.enum(["preset", "preset_modified", "custom", "one_off"]).optional(), presetId: id.optional(),
  dayModel: z.enum(["civil", "jewish"]).optional(), target: integer.optional(), totalTarget: integer.optional(),
  targetUnit: z.string().max(100).optional(),
  failureMode: z.enum(["punishing", "forgiving", "kill_streak"]).optional(),
  carryover: z.enum(["drop", "rollover", "backlog"]).optional(),
  ifUnfinished: z.enum(["forgive", "backlog", "track-failure", "kill-streak"]).optional(),
  onMiss: z.enum(["ignore", "track"]).optional(), killOnMiss: z.boolean().optional(), noGettingAhead: z.boolean().optional(),
  startsAt: z.string().max(100).optional(), expiresAt: z.string().max(100).optional(),
  preferredMonthDay: z.union([z.literal("first"), z.literal("last"), z.number().int().min(1).max(31)]).optional(),
  lockInDays: z.boolean().optional(), adhoc: z.boolean().optional(),
  startDate: date.optional(), endDate: date.optional(), dueDate: date.optional(), endAfterPeriods: integer.optional(),
  programKey: z.enum(["daf-yomi", "omer"]).optional(), completedAt: timestamp.optional(), pausedAt: timestamp.optional(),
  activeDays: z.array(z.enum(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])).transform(v => [...new Set(v)]).optional(),
  exclusions: z.array(z.string().max(100)).transform(v => [...new Set(v)]).optional(),
  excludes: z.object({ categories: z.array(z.string()).optional(), individual: z.array(z.string().max(100)).transform(v => [...new Set(v)]).optional() }).optional(),
  milestones: z.array(milestone).optional(),
}).passthrough().transform(value => ({ ...value, type: value.type ?? (value.measure === "numeric" ? "quantified" as const : "binary" as const) }));

export function parseGoalSnapshot(raw: unknown): Goal[] | null {
  const input = Array.isArray(raw) ? raw : raw && typeof raw === "object" ? (raw as { goals?: unknown }).goals : null;
  const parsed = z.array(schema).safeParse(input);
  if (!parsed.success) return null;
  const goals = parsed.data as Goal[];
  const byId = new Map(goals.map(goal => [goal.id, goal]));
  if (byId.size !== goals.length) return null;
  const milestoneIds = new Set<string>();
  for (const goal of goals) {
    if (goal.startDate && goal.endDate && goal.endDate < goal.startDate) return null;
    for (const milestone of goal.milestones ?? []) {
      if (milestoneIds.has(milestone.id)) return null;
      milestoneIds.add(milestone.id);
    }
    const ancestors = new Set([goal.id]);
    let parent = goal.parentGoalId;
    while (parent) {
      if (!byId.has(parent) || ancestors.has(parent)) return null;
      ancestors.add(parent);
      parent = byId.get(parent)?.parentGoalId;
    }
  }
  return goals;
}
