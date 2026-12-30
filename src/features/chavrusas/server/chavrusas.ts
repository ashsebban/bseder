import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma, type ChavrusaSession } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { cardsFor, linkChavrusa } from "@/features/people/server/people";
import { TOGETHER, type Chavrusa as Shown, type Details } from "../lib/learning";
import { addDaysIso, clockIn, convert, plannedDays, slotsIn, type Slot, type When } from "../lib/when";
import { addEntries, GOAL, membersOf, otherName, removeEntries, SESSION, slotsOf, writeEntry, writeGoal, writeSiyum, type Row, type Tx } from "./tracker";

/** How far ahead sessions are put on the calendar, and when to add more. */
const AHEAD = 28, TOP_UP = 21;
const MAX_CHAVRUSAS = 20;
const WEEK = 7 * 86_400_000;
const person = { select: { displayName: true, avatarUrl: true } } as const;
const include = { owner: person, partner: person } as const;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const mine = (userId: string) => ({ OR: [{ ownerId: userId }, { partnerId: userId }] });
const zoneOf = (c: Row, userId: string) => membersOf(c).find(m => m.userId === userId)!.zone;
const todayFor = (c: { timeZone: string }) => clockIn(c.timeZone, Date.now()).date;

/** The same lock that saving goals and the calendar takes, so the two never overlap. */
const lock = (tx: Tx, ids: (string | null)[]) => tx.$queryRaw`SELECT id FROM users WHERE id IN (${Prisma.join([...new Set(ids.filter((id): id is string => !!id))].sort())}) ORDER BY id FOR UPDATE`;
const slow = { maxWait: 10_000, timeout: 30_000 };

/** Every change goes through here: only by the two people, and one at a time. Answers whose calendars changed. */
async function change(userId: string, id: string, work: (tx: Tx, c: Row) => Promise<unknown>): Promise<string[]> {
  const found = await db.chavrusa.findFirst({ where: { id, ...mine(userId) }, select: { ownerId: true, partnerId: true } });
  if (!found) throw new ApiRouteError("Chavrusa not found", 404);
  return db.$transaction(async tx => {
    await lock(tx, [found.ownerId, found.partnerId]);
    const c = await tx.chavrusa.findFirst({ where: { id, ...mine(userId) }, include });
    if (!c || c.partnerId !== found.partnerId) throw new ApiRouteError("Chavrusa changed. Try again", 409);
    await work(tx, c);
    return membersOf(c).map(m => m.userId);
  }, slow);
}
const fresh = (tx: Tx, id: string) => tx.chavrusa.findUniqueOrThrow({ where: { id }, include });

/** Writes out the coming weeks. Days already there, moved or skipped are left alone. */
async function plan(tx: Tx, c: Row) {
  if (c.status !== "active") return;
  const today = todayFor(c), until = addDaysIso(today, AHEAD);
  const from = [c.startsOn, today, c.plannedUntil ? addDaysIso(c.plannedUntil, 1) : ""].sort().at(-1)!;
  const taken = new Set((await tx.chavrusaSession.findMany({ where: { chavrusaId: c.id, slot: { gte: from, lte: until } }, select: { slot: true } })).map(s => s.slot));
  const sessions: ChavrusaSession[] = plannedDays(slotsOf(c), from, until).filter(w => !taken.has(w.date))
    .map(w => ({ id: randomUUID(), chavrusaId: c.id, slot: w.date, ...w, minutes: c.minutes, status: "planned", amount: null, askDate: null, askTime: null, askBy: null }));
  if (sessions.length) await tx.chavrusaSession.createMany({ data: sessions });
  for (const member of membersOf(c)) await addEntries(tx, c, member, sessions);
  await tx.chavrusa.update({ where: { id: c.id }, data: { plannedUntil: until } });
}
/** Takes off what is still ahead, for a new schedule or because it's over. */
async function clearAhead(tx: Tx, c: Row) {
  const now = clockIn(c.timeZone, Date.now());
  const ahead = await tx.chavrusaSession.findMany({ where: { chavrusaId: c.id, status: "planned", OR: [{ date: { gt: now.date } }, { date: now.date, time: { gt: now.time } }] }, select: { id: true } });
  const ids = ahead.map(s => s.id);
  await removeEntries(tx, membersOf(c).map(m => m.userId), ids);
  await tx.chavrusaSession.deleteMany({ where: { id: { in: ids } } });
}

/** Keeps the coming weeks filled in, for whoever opens the app. Costs one small question when there is nothing to do. */
export async function topUp(userId: string) {
  const short = await db.chavrusa.findMany({ where: { status: "active", AND: [mine(userId), { OR: [{ plannedUntil: null }, { plannedUntil: { lt: addDaysIso(new Date().toISOString().slice(0, 10), TOP_UP) } }] }] }, select: { id: true } });
  for (const { id } of short) await change(userId, id, plan).catch(error => console.error("[chavrusas] planning ahead failed", error));
}

export async function list(userId: string): Promise<Shown[]> {
  const rows = await db.chavrusa.findMany({ where: mine(userId), include: { ...include, sessions: { orderBy: [{ date: "asc" }, { time: "asc" }] } }, orderBy: { createdAt: "asc" } });
  // Someone with a card in People has the same name and picture here.
  const cards = await cardsFor(userId, rows.map(r => r.id)), account = (c: Row) => c.ownerId === userId ? c.partnerId : c.ownerId;
  const cardOf = (c: Row) => cards.get(c.id) ?? (account(c) ? cards.get(rows.find(r => account(r) === account(c) && cards.has(r.id))?.id ?? "") : undefined);
  return rows.map(c => {
    const zone = zoneOf(c, userId), card = cardOf(c), theirZone = membersOf(c).find(m => m.userId !== userId)?.zone ?? zone;
    const other = userId === c.ownerId ? c.partner : c.owner;
    const here = (w: When) => convert(w, c.timeZone, zone);
    return {
      id: c.id, name: card?.name ?? otherName(c, userId), fullName: otherName(c, userId), hasCard: !!card, avatar: card?.photo || ((c.partnerId ? other?.avatarUrl : null) ?? null), joined: !!c.partnerId, partnerName: c.partnerName,
      subject: c.subject, unit: c.unit as Shown["unit"], perSession: c.perSession, total: c.total, already: c.already, minutes: c.minutes, startsOn: c.startsOn,
      slots: slotsIn(slotsOf(c), c.timeZone, zone, todayFor(c)), status: c.status as Shown["status"], finishedOn: c.finishedOn,
      siyum: c.siyumOn && c.siyumTime ? here({ date: c.siyumOn, time: c.siyumTime }) : null,
      inviteUntil: !c.partnerId && c.inviteUntil && c.inviteUntil > new Date() ? c.inviteUntil.toISOString() : null,
      sessions: c.sessions.map(s => {
        const at = here(s), there = convert(s, c.timeZone, theirZone);
        return { id: s.id, extra: s.slot.startsWith("x-"), ...at, minutes: s.minutes, status: s.status as Shown["sessions"][number]["status"], amount: s.amount, theirs: there.time === at.time ? null : there.time,
          ask: s.askDate && s.askTime ? { ...here({ date: s.askDate, time: s.askTime }), mine: s.askBy === userId } : null };
      }),
    };
  });
}
export const waitingFor = (userId: string) => db.chavrusaSession.count({ where: { status: "planned", askBy: { not: null }, NOT: { askBy: userId }, chavrusa: { status: "active", ...mine(userId) } } });

export async function create(userId: string, zone: string, details: Details, person?: string): Promise<string[]> {
  if (await db.chavrusa.count({ where: mine(userId) }) >= MAX_CHAVRUSAS) throw new ApiRouteError("Too many chavrusas", 409);
  return db.$transaction(async tx => {
    await lock(tx, [userId]);
    const { id } = await tx.chavrusa.create({ data: { ...details, slots: details.slots, ownerId: userId, ownerZone: zone, timeZone: zone, startsOn: clockIn(zone, Date.now()).date } });
    if (person) await linkChavrusa(tx, userId, person, details.partnerName, id);
    const c = await fresh(tx, id);
    await writeGoal(tx, c, { userId, zone });
    await plan(tx, c);
    return [userId];
  }, slow);
}
export const edit = (userId: string, id: string, details: Details) => change(userId, id, async (tx, c) => {
  const { slots: given, partnerName, ...rest } = details;
  const slots = slotsIn(given, zoneOf(c, userId), c.timeZone, todayFor(c));
  if (new Set(slots.map(s => s.day)).size !== slots.length) throw new ApiRouteError("Two of these fall on one day for your chavrusa", 400);
  if (rest.unit !== c.unit && c.unit !== TOGETHER && await tx.chavrusaSession.count({ where: { chavrusaId: id, status: "done", amount: { gt: 0 } } })) {
    throw new ApiRouteError("Cannot change the unit of recorded learning", 409);
  }
  const isNewPlan = JSON.stringify(slots) !== JSON.stringify(slotsIn(slotsOf(c), c.timeZone, c.timeZone, todayFor(c))) || rest.minutes !== c.minutes || rest.perSession !== c.perSession;
  if (isNewPlan) await clearAhead(tx, c);
  await tx.chavrusa.update({ where: { id }, data: { ...rest, slots: slots as unknown as Prisma.InputJsonValue, ...(c.partnerId ? {} : { partnerName }), ...(isNewPlan ? { plannedUntil: null } : {}) } });
  const next = await fresh(tx, id);
  for (const member of membersOf(next)) await writeGoal(tx, next, member);
  // "3 amudim" and "1 session" aren't the same kind of number, so changing between them keeps the times but not the amounts.
  if ((c.unit === TOGETHER) !== (next.unit === TOGETHER)) {
    await tx.chavrusaSession.updateMany({ where: { chavrusaId: id, status: "done" }, data: { amount: next.unit === TOGETHER ? 1 : 0 } });
  }
  if (c.unit !== next.unit || c.perSession !== next.perSession) {
    for (const s of await tx.chavrusaSession.findMany({ where: { chavrusaId: id } })) await writeEntry(tx, next, s);
  }
  if (isNewPlan) await plan(tx, next);
});

async function sessionIn(tx: Tx, c: Row, sessionId: string) {
  const s = await tx.chavrusaSession.findFirst({ where: { id: sessionId, chavrusaId: c.id } });
  if (!s) throw new ApiRouteError("Session not found", 404);
  return s;
}
const noAsk = { askDate: null, askTime: null, askBy: null };
type Outcome = { status: "done"; amount: number; minutes?: number } | { status: "skipped" | "planned"; amount: null };
export const settle = (userId: string, id: string, sessionId: string, result: Outcome) => change(userId, id, async (tx, c) => {
  await sessionIn(tx, c, sessionId);
  await writeEntry(tx, c, await tx.chavrusaSession.update({ where: { id: sessionId }, data: { ...result, ...noAsk } }));
});
/** Learned at a time that wasn't planned. */
export const addSession = (userId: string, id: string, when: When, minutes: number, amount: number) => change(userId, id, async (tx, c) => {
  const s = await tx.chavrusaSession.create({ data: { chavrusaId: id, slot: "x-" + randomBytes(6).toString("hex"), ...convert(when, zoneOf(c, userId), c.timeZone), minutes, status: "done", amount } });
  await writeEntry(tx, c, s);
});
const moveTo = async (tx: Tx, c: Row, id: string, to: When) =>
  writeEntry(tx, c, await tx.chavrusaSession.update({ where: { id }, data: { ...to, status: "planned", amount: null, ...noAsk } }), { moved: true });
/** Moves it right away, or asks the other person if they are here to answer. */
export const move = (userId: string, id: string, sessionId: string, when: When) => change(userId, id, async (tx, c) => {
  const s = await sessionIn(tx, c, sessionId), to = convert(when, zoneOf(c, userId), c.timeZone);
  if (s.status === "done") throw new ApiRouteError("Already learned", 409);
  if (!c.partnerId) return moveTo(tx, c, sessionId, to);
  await tx.chavrusaSession.update({ where: { id: sessionId }, data: { askDate: to.date, askTime: to.time, askBy: userId } });
});
export const answer = (userId: string, id: string, sessionId: string, yes: boolean) => change(userId, id, async (tx, c) => {
  const s = await sessionIn(tx, c, sessionId);
  if (!s.askDate || !s.askTime) throw new ApiRouteError("Nothing to answer", 409);
  if (!yes) return tx.chavrusaSession.update({ where: { id: sessionId }, data: noAsk });
  if (s.askBy === userId) throw new ApiRouteError("Only your chavrusa can say yes", 403);
  await moveTo(tx, c, sessionId, { date: s.askDate, time: s.askTime });
});

export const finish = (userId: string, id: string) => change(userId, id, async (tx, c) => {
  if (c.status === "finished") return;
  await clearAhead(tx, c);
  await tx.chavrusa.update({ where: { id }, data: { status: "finished", finishedOn: todayFor(c) } });
  const next = await fresh(tx, id);
  for (const member of membersOf(next)) await writeGoal(tx, next, member);
});
export const reopen = (userId: string, id: string) => change(userId, id, async (tx) => {
  await tx.chavrusa.update({ where: { id }, data: { status: "active", finishedOn: null, plannedUntil: null } });
  const next = await fresh(tx, id);
  for (const member of membersOf(next)) await writeGoal(tx, next, member);
  await plan(tx, next);
});
export const setSiyum = (userId: string, id: string, when: When) => change(userId, id, async (tx, c) => {
  if (c.status !== "finished") throw new ApiRouteError("Finish first", 409);
  const at = convert(when, zoneOf(c, userId), c.timeZone);
  await tx.chavrusa.update({ where: { id }, data: { siyumOn: at.date, siyumTime: at.time } });
  await writeSiyum(tx, await fresh(tx, id));
});

/** One invite at a time, for a week. */
export async function invite(userId: string, id: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  await change(userId, id, async (tx, c) => {
    if (c.partnerId) throw new ApiRouteError("Already joined", 409);
    await tx.chavrusa.update({ where: { id }, data: { inviteHash: hash(token), inviteUntil: new Date(Date.now() + WEEK) } });
  });
  return token;
}
async function invited(token: string, tx: Tx = db) {
  const c = await tx.chavrusa.findFirst({ where: { inviteHash: hash(token), inviteUntil: { gt: new Date() }, partnerId: null, owner: { deletedAt: null } }, include });
  if (!c) throw new ApiRouteError("Invite not found", 404);
  return c;
}
export async function peek(userId: string, zone: string, token: string): Promise<{ from: string; subject: string; slots: Slot[]; yours: boolean }> {
  const c = await invited(token);
  return { from: c.owner.displayName?.trim() || "Someone", subject: c.subject, slots: slotsIn(slotsOf(c), c.timeZone, zone, todayFor(c)), yours: c.ownerId === userId };
}
export async function join(userId: string, zone: string, token: string): Promise<string[]> {
  const { ownerId } = await invited(token);
  if (ownerId === userId) throw new ApiRouteError("This is your own invite", 409);
  return db.$transaction(async tx => {
    await lock(tx, [userId, ownerId]);
    const { id } = await invited(token, tx);
    await tx.chavrusa.update({ where: { id }, data: { partnerId: userId, partnerZone: zone, inviteHash: null, inviteUntil: null } });
    const c = await fresh(tx, id);
    for (const member of membersOf(c)) await writeGoal(tx, c, member); // the owner's now has their real name
    await addEntries(tx, c, { userId, zone }, await tx.chavrusaSession.findMany({ where: { chavrusaId: id } }));
    return [userId, ownerId];
  }, slow);
}

/** One person stops. What they learned stays in their own history, and the other keeps the chavrusa. */
async function drop(tx: Tx, c: Row, userId: string, forget = false) {
  const ahead = await tx.chavrusaSession.findMany({ where: { chavrusaId: c.id, status: "planned" }, select: { id: true } });
  await removeEntries(tx, [userId], ahead.map(s => s.id));
  await tx.goal.updateMany({ where: { userId, clientId: GOAL + c.id, status: "ongoing" }, data: { status: "archived", archivedAt: new Date() } });
  if (!c.partnerId) return tx.chavrusa.delete({ where: { id: c.id } });
  const stays = c.ownerId === userId ? { ownerId: c.partnerId, ownerZone: c.partnerZone ?? c.timeZone } : {};
  const theirId = c.ownerId === userId ? c.partnerId : c.ownerId;
  await tx.chavrusa.update({ where: { id: c.id }, data: { ...stays, partnerId: null, partnerZone: null, partnerName: forget ? "Your chavrusa" : otherName(c, theirId).slice(0, 60) } });
  await tx.chavrusaSession.updateMany({ where: { chavrusaId: c.id, askBy: { not: null } }, data: noAsk });
}
export const leave = (userId: string, id: string) => change(userId, id, (tx, c) => drop(tx, c, userId));
/** For someone deleting their account. */
export async function leaveAll(tx: Tx, userId: string) {
  for (const c of await tx.chavrusa.findMany({ where: mine(userId), include })) await drop(tx, c, userId, true);
}

/**
 * Someone ticked or reopened a session on their own calendar. Both sides always match after a change here, so any
 * difference is what they just did. Answers whose calendars changed besides theirs.
 */
export async function readFromCalendar(userId: string): Promise<string[]> {
  if (!await db.chavrusa.count({ where: mine(userId) })) return [];
  const rows = await db.assignment.findMany({ where: { userId, deletedAt: null, clientId: { startsWith: SESSION } }, select: { clientId: true, completed: true, status: true, targetAmount: true } });
  const byId = new Map(rows.map(r => [r.clientId!.slice(SESSION.length), r]));
  const sessions = await db.chavrusaSession.findMany({ where: { id: { in: [...byId.keys()] }, chavrusa: mine(userId) }, include: { chavrusa: { select: { perSession: true } } } });
  const changed = sessions.flatMap((s): { s: ChavrusaSession; result: Outcome }[] => {
    const row = byId.get(s.id)!;
    // A calendar tick is attendance only when the partners chose their own pace.
    const amount = s.chavrusa.perSession ? row.targetAmount ?? s.chavrusa.perSession : s.amount ?? 0;
    if (row.completed && (s.status !== "done" || amount !== s.amount)) return [{ s, result: { status: "done", amount } }];
    return !row.completed && row.status !== "skipped" && s.status === "done" ? [{ s, result: { status: "planned", amount: null } }] : [];
  });
  const others = new Set<string>();
  for (const { s, result } of changed) {
    const ids = await change(userId, s.chavrusaId, async (tx, c) => writeEntry(tx, c, await tx.chavrusaSession.update({ where: { id: s.id }, data: { ...result, ...noAsk } }), { except: userId }));
    for (const id of ids) if (id !== userId) others.add(id);
  }
  return [...others];
}
