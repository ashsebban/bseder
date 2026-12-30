import { randomUUID } from "node:crypto";
import type { Chavrusa, ChavrusaSession, Prisma } from "@prisma/client";
import { computePeriodKey } from "@/features/planner/lib/period-key";
import { isoAndHHMMToUtcDateTime, isoToUtcDate } from "@/lib/date";
import { NO_SUBJECT, UNITS, type Unit } from "../lib/learning";
import type { Slot } from "../lib/when";
import { convert } from "../lib/when";

// Writes a chavrusa into each person's own goal and calendar, as ordinary rows. Their devices pick those up like a
// change made on another device, so the calendar, streaks and Google Calendar need to know nothing about chavrusas.

export type Tx = Prisma.TransactionClient;
export type Row = Chavrusa & { owner: { displayName: string | null; avatarUrl: string | null }; partner: { displayName: string | null; avatarUrl: string | null } | null };
export interface Member { userId: string; zone: string }

export const GOAL = "chavrusa-", SESSION = "chavrusa-s-", SIYUM = "chavrusa-siyum-";
export const membersOf = (c: Chavrusa): Member[] => [{ userId: c.ownerId, zone: c.ownerZone }, ...(c.partnerId ? [{ userId: c.partnerId, zone: c.partnerZone ?? c.timeZone }] : [])];
export const slotsOf = (c: Chavrusa) => c.slots as unknown as Slot[];
/** What this person calls the other one. */
export function otherName(c: Row, userId: string): string {
  const other = userId === c.ownerId ? c.partner : c.owner;
  return other?.displayName?.trim() || (userId === c.ownerId ? c.partnerName : "Your chavrusa");
}

const goalAt = (userId: string, clientId: string) => ({ userId_clientId: { userId, clientId } });

/** Makes or updates one person's goal. Theirs to delete: after that nothing brings it back. */
export async function writeGoal(tx: Tx, c: Row, { userId }: Member): Promise<string> {
  const clientId = GOAL + c.id;
  const paced = c.perSession > 0 && c.unit !== "session";
  const values = {
    carryover: paced ? "rollover" : "drop",
    title: `${c.subject || NO_SUBJECT} with ${otherName(c, userId)}`, target: (c.perSession || 1) * slotsOf(c).length,
    targetUnit: paced ? UNITS[c.unit as Unit][1] : "sessions", totalTarget: paced ? c.total : null,
    status: c.status === "finished" ? "done" : "ongoing", completedAt: c.finishedOn ? isoToUtcDate(c.finishedOn) : null,
  };
  const goal = await tx.goal.upsert({
    where: goalAt(userId, clientId), update: values, select: { id: true },
    create: { userId, clientId, ...values, cadence: "weekly", measure: "numeric", source: "custom", failureMode: "forgiving", startDate: isoToUtcDate(c.startsOn) },
  });
  return goal.id;
}

function entry(c: Chavrusa, s: ChavrusaSession, zone: string) {
  const { date, time } = convert(s, c.timeZone, zone);
  return {
    date: isoToUtcDate(date), scheduledTime: time, durationMins: s.minutes, periodKey: computePeriodKey("weekly", new Date(date + "T12:00:00")) ?? null,
    ...outcome(c, s, date, time),
  };
}
const outcome = (c: Chavrusa, s: ChavrusaSession, date: string, time: string) => ({
  targetAmount: c.perSession === 0 ? 1 : s.amount ?? c.perSession, completed: s.status === "done", status: s.status === "done" ? "completed" : s.status,
  completedAt: s.status === "done" ? isoAndHHMMToUtcDateTime(date, time) : null,
  ...(s.status === "done" ? { durationMins: s.minutes } : {}), // how long it really was
});

/** New sessions, for one person. */
export async function addEntries(tx: Tx, c: Row, member: Member, sessions: ChavrusaSession[]) {
  const goalId = await tx.goal.findUnique({ where: goalAt(member.userId, GOAL + c.id), select: { id: true } }).then(g => g?.id);
  if (goalId && sessions.length) await tx.assignment.createMany({ data: sessions.map(s => ({ id: randomUUID(), clientId: SESSION + s.id, userId: member.userId, goalId, ...entry(c, s, member.zone) })) });
}

/** One session changed. If only what came of it changed, a time someone gave it on their own calendar stays. */
export async function writeEntry(tx: Tx, c: Row, s: ChavrusaSession, { moved = false, except }: { moved?: boolean; except?: string } = {}) {
  for (const member of membersOf(c)) {
    if (member.userId === except) continue;
    const at = { userId_clientId: { userId: member.userId, clientId: SESSION + s.id } };
    const old = await tx.assignment.findUnique({ where: at });
    if (!old) { await addEntries(tx, c, member, [s]); continue; }
    const date = old.date.toISOString().slice(0, 10);
    await tx.assignment.update({ where: at, data: { deletedAt: null, ...(moved || old.deletedAt ? entry(c, s, member.zone) : outcome(c, s, date, old.scheduledTime ?? s.time)) } });
  }
}
export const removeEntries = (tx: Tx, userIds: string[], sessionIds: string[]) =>
  tx.assignment.updateMany({ where: { userId: { in: userIds }, clientId: { in: sessionIds.map(id => SESSION + id) }, deletedAt: null }, data: { deletedAt: new Date() } });

/** The siyum itself, on both calendars. */
export async function writeSiyum(tx: Tx, c: Row) {
  if (!c.siyumOn || !c.siyumTime) return;
  for (const { userId, zone } of membersOf(c)) {
    const { date, time } = convert({ date: c.siyumOn, time: c.siyumTime }, c.timeZone, zone), clientId = SIYUM + c.id;
    const values = { title: `Siyum on ${c.subject} with ${otherName(c, userId)}`, dueDate: isoToUtcDate(date) };
    const goal = await tx.goal.upsert({ where: goalAt(userId, clientId), update: values, select: { id: true },
      create: { userId, clientId, ...values, cadence: "one-time", measure: "binary", source: "one_off", startDate: isoToUtcDate(date) } });
    const when = { date: isoToUtcDate(date), scheduledTime: time, durationMins: 60, deletedAt: null };
    await tx.assignment.upsert({ where: { userId_clientId: { userId, clientId } }, update: when, create: { userId, clientId, goalId: goal.id, ...when } });
  }
}
