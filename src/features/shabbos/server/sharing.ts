import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { addPlan } from "../lib/merge-plan";
import { EMPTY_PLAN, planSchema, type ShabbosPlan } from "../lib/plan";

type Tx = Prisma.TransactionClient;
const DAY = 86_400_000;
const MAX_PEOPLE = 8;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const nameOf = (user: { displayName: string | null }) => user.displayName?.trim() || "Someone";

export const readPlan = (data: unknown): ShabbosPlan => { const parsed = planSchema.safeParse(data); return parsed.success ? parsed.data : EMPTY_PLAN; };
/** Says which plan a page is showing without giving away whose account it is. */
export const listKey = (ownerId: string) => hash("shabbos-list:" + ownerId).slice(0, 16);

/** Whose plan this person uses: the one they joined, or their own. Every read and write of a plan goes through here. */
export async function planOwner(userId: string, tx: Tx = db): Promise<string> {
  const share = await tx.shabbosShare.findFirst({ where: { memberId: userId, owner: { deletedAt: null } }, select: { ownerId: true } });
  return share?.ownerId ?? userId;
}

export interface SharePerson { id: string; name: string; avatar: string | null; you: boolean; owner: boolean }
export interface ShareState { people: SharePerson[]; isOwner: boolean; inviteUntil: string | null }

export async function shareState(userId: string): Promise<ShareState> {
  const ownerId = await planOwner(userId);
  const user = { select: { id: true, displayName: true, avatarUrl: true } };
  const [owner, shares, invite] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: ownerId }, ...user }),
    db.shabbosShare.findMany({ where: { ownerId, member: { deletedAt: null } }, orderBy: { joinedAt: "asc" }, select: { member: user } }),
    db.shabbosInvite.findUnique({ where: { ownerId } }),
  ]);
  const isOwner = ownerId === userId;
  return {
    isOwner,
    people: [owner, ...shares.map(s => s.member)].map(p => ({ id: p.id, name: nameOf(p), avatar: p.avatarUrl, you: p.id === userId, owner: p.id === ownerId })),
    inviteUntil: isOwner && invite && invite.expiresAt > new Date() ? invite.expiresAt.toISOString() : null,
  };
}

/** One invite at a time, for one person, for a week. Only a scrambled copy is kept, so the link can't be read back. */
export async function createInvite(userId: string): Promise<string> {
  if (await planOwner(userId) !== userId) throw new ApiRouteError("Only the person who started sharing can invite", 403);
  if (await db.shabbosShare.count({ where: { ownerId: userId } }) >= MAX_PEOPLE - 1) throw new ApiRouteError("This list is full", 409);
  const token = randomBytes(24).toString("base64url");
  const data = { tokenHash: hash(token), expiresAt: new Date(Date.now() + 7 * DAY) };
  await db.shabbosInvite.upsert({ where: { ownerId: userId }, create: { ownerId: userId, ...data }, update: data });
  return token;
}
export const cancelInvite = (userId: string) => db.shabbosInvite.deleteMany({ where: { ownerId: userId } });

async function inviteFrom(token: string, tx: Tx = db) {
  const invite = await tx.shabbosInvite.findUnique({ where: { tokenHash: hash(token) }, include: { owner: { select: { id: true, displayName: true, deletedAt: true } } } });
  if (!invite || invite.expiresAt <= new Date() || invite.owner.deletedAt) throw new ApiRouteError("Invite not found", 404);
  return invite;
}
export async function peekInvite(userId: string, token: string) {
  const { owner } = await inviteFrom(token);
  return { from: nameOf(owner), yours: owner.id === userId };
}

/** One at a time for these people, so two invites crossing can't leave each using the other's plan. */
const lock = (tx: Tx, ids: string[]) => tx.$queryRaw`SELECT id FROM users WHERE id IN (${Prisma.join([...ids].sort())}) ORDER BY id FOR UPDATE`;
/** Shabbosim that aren't over yet, anywhere in the world. "shopping" sorts after every date, so that list is always included. */
const current = () => new Date(Date.now() - DAY).toISOString().slice(0, 10);
const write = (tx: Tx, userId: string, endsOn: string, plan: ShabbosPlan) => tx.shabbosPlan.upsert({
  where: { userId_endsOn: { userId, endsOn } }, create: { userId, endsOn, data: plan }, update: { data: plan, revision: { increment: 1 } },
});

export async function join(userId: string, token: string) {
  const found = await inviteFrom(token);
  await db.$transaction(async tx => {
    await lock(tx, [userId, found.ownerId]);
    const { ownerId } = await inviteFrom(token, tx);
    if (ownerId === userId) throw new ApiRouteError("This is your own invite", 409);
    if (await planOwner(ownerId, tx) !== ownerId) throw new ApiRouteError("Invite not found", 404);
    if (await planOwner(userId, tx) !== userId || await tx.shabbosShare.count({ where: { ownerId: userId } })) throw new ApiRouteError("Already sharing", 409);
    if (await tx.shabbosShare.count({ where: { ownerId } }) >= MAX_PEOPLE - 1) throw new ApiRouteError("This list is full", 409);
    if (!(await tx.shabbosInvite.deleteMany({ where: { ownerId, tokenHash: hash(token) } })).count) throw new ApiRouteError("Invite not found", 404);
    await tx.shabbosInvite.deleteMany({ where: { ownerId: userId } });
    await tx.shabbosShare.upsert({ where: { memberId: userId }, create: { memberId: userId, ownerId }, update: { ownerId, joinedAt: new Date() } });
    for (const mine of await tx.shabbosPlan.findMany({ where: { userId, endsOn: { gte: current() } } })) {
      const theirs = await tx.shabbosPlan.findUnique({ where: { userId_endsOn: { userId: ownerId, endsOn: mine.endsOn } } });
      await write(tx, ownerId, mine.endsOn, addPlan(readPlan(theirs?.data), readPlan(mine.data)));
    }
  });
}

/** Someone leaves, or is removed. They go on with a copy of the plan, so nobody loses a list on a Friday. */
export async function endShare(userId: string, memberId: string) {
  const ownerId = await planOwner(userId);
  if (userId !== memberId && userId !== ownerId) throw new ApiRouteError("Only the person who started sharing can do that", 403);
  await db.$transaction(async tx => {
    await lock(tx, [memberId, ownerId]);
    if (!(await tx.shabbosShare.deleteMany({ where: { memberId, ownerId } })).count) {
      if (memberId === userId) return; // Already left.
      throw new ApiRouteError("Not on this list", 404);
    }
    // Family one of them offered the other goes with it.
    await tx.personInvite.deleteMany({ where: { OR: [{ ownerId, takerId: memberId }, { ownerId: memberId, takerId: ownerId }] } });
    for (const plan of await tx.shabbosPlan.findMany({ where: { userId: ownerId }, orderBy: { endsOn: "desc" }, take: 4 })) await write(tx, memberId, plan.endsOn, readPlan(plan.data));
  });
}
