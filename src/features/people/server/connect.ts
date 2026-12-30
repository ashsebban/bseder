import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { offerFor, offerSchema, type Offer } from "../lib/offer";
import type { Gender, Kind } from "../lib/relations";
import { linkTo, pieces, saved, setKidsIn, slow, tidy, tieOne, write, type Tx } from "./people";

// Connecting: two people who each said yes. It lets nobody read anything. It only means they know each other here.

const WEEK = 7 * 86_400_000, MAX_WAITING = 50;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const nameOf = (user: { displayName: string | null }) => user.displayName?.trim() || "Someone";
const pair = (x: string, y: string) => { const [aId, bId] = [x, y].sort(); return { aId: aId!, bId: bId! }; };
const lockAll = (tx: Tx, ids: string[]) => tx.$queryRaw`SELECT id FROM users WHERE id IN (${Prisma.join([...new Set(ids)].sort())}) ORDER BY id FOR UPDATE`;

async function giver(userId: string) {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { displayName: true, preferences: { select: { gender: true } } } });
  return { name: nameOf(u), gender: (u.preferences?.gender === "male" ? "m" : u.preferences?.gender === "female" ? "f" : "") as Gender };
}
/** A link for one person, for a week, with only the ones who were left ticked. A new one replaces the last. */
export async function invite(userId: string, personId: string, give: readonly string[], kids: boolean): Promise<string> {
  const { people, families } = await pieces(db, userId), p = people.find(x => x.id === personId);
  if (!p) throw new ApiRouteError("Person not found", 404);
  if (p.joined) throw new ApiRouteError("Already on Beseder with you", 409);
  const all = offerFor(p, people, families, await giver(userId)), chosen = all.people.filter(o => give.includes(o.id)).slice(0, 41);
  const offer = offerSchema.parse({ people: chosen, kids: kids && chosen.some(o => o.kind === "spouse") ? all.kids : 0 });
  const token = randomBytes(24).toString("base64url"), data = { tokenHash: hash(token), takerId: null, offer, expiresAt: new Date(Date.now() + WEEK) };
  await db.personInvite.deleteMany({ where: { ownerId: userId, takerId: null, expiresAt: { lte: new Date() } } });
  if (await db.personInvite.count({ where: { ownerId: userId, takerId: null, NOT: { personId } } }) >= MAX_WAITING) throw new ApiRouteError("Too many invites", 409);
  await db.personInvite.upsert({ where: { ownerId_personId: { ownerId: userId, personId } }, create: { ownerId: userId, personId, ...data }, update: data });
  return token;
}
export const uninvite = (userId: string, personId: string) => db.personInvite.deleteMany({ where: { ownerId: userId, personId, takerId: null } });

async function inviteFrom(token: string, tx: Tx = db) {
  const found = await tx.personInvite.findUnique({ where: { tokenHash: hash(token) }, include: { owner: { select: { id: true, displayName: true, deletedAt: true } } } });
  if (!found || found.expiresAt <= new Date() || found.owner.deletedAt) throw new ApiRouteError("Invite not found", 404);
  return found;
}
export async function peek(userId: string, token: string) {
  const { owner } = await inviteFrom(token);
  return { from: nameOf(owner), yours: owner.id === userId };
}
export async function join(userId: string, token: string) {
  const { ownerId } = await inviteFrom(token);
  if (ownerId === userId) throw new ApiRouteError("This is your own invite", 409);
  await db.$transaction(async tx => {
    await lockAll(tx, [userId, ownerId]);
    const found = await inviteFrom(token, tx), offer = offerSchema.parse(found.offer), ids = pair(userId, ownerId);
    await tx.connection.upsert({ where: { aId_bId: ids }, create: ids, update: {} });
    if (offer.people.length) await tx.personInvite.update({ where: { id: found.id }, data: { tokenHash: null, takerId: userId } });
    else await tx.personInvite.delete({ where: { id: found.id } });
    // The card it was sent from is theirs from now on, so they aren't in the list twice.
    const card = (await pieces(tx, ownerId)).people.find(p => p.id === found.personId), link = linkTo(ownerId, userId);
    if (card) { const now = saved(card, card); await write(tx, ownerId, { ...now, chavrusas: [...new Set([...now.chavrusas, link])].slice(-60) }); }
  }, slow);
}
export async function disconnect(userId: string, personId: string) {
  const link = (await pieces(db, userId)).people.find(p => p.id === personId)?.link;
  const all = await db.connection.findMany({ where: { OR: [{ aId: userId }, { bId: userId }] } });
  const other = all.map(c => c.aId === userId ? c.bId : c.aId).find(id => linkTo(userId, id) === link);
  if (!other) return;
  await db.$transaction([db.connection.deleteMany({ where: pair(userId, other) }), db.personInvite.deleteMany({ where: { OR: [{ ownerId: userId, takerId: other }, { ownerId: other, takerId: userId }] } })]);
}

/** What is waiting for this person's yes or no. The names are only shown once they ask to see them. */
export async function offerTo(userId: string): Promise<(Offer & { id: string; from: string }) | undefined> {
  const found = await db.personInvite.findFirst({ where: { takerId: userId, owner: { deletedAt: null } }, include: { owner: { select: { displayName: true } } }, orderBy: { expiresAt: "asc" } });
  const read = found && offerSchema.safeParse(found.offer);
  return read?.success ? { ...read.data, id: found!.id, from: nameOf(found!.owner) } : undefined;
}
export const waiting = async (userId: string) => new Set((await db.personInvite.findMany({ where: { ownerId: userId, takerId: null, expiresAt: { gt: new Date() } }, select: { personId: true } })).map(i => i.personId));

export interface Kept { /** Which one of the offered. */ at: number; kind: Kind; gender: Gender }
/** Puts the ones they kept in their own People. Someone they already have by that name is that person, and what they wrote themselves stays. */
export async function answer(userId: string, id: string, keep: readonly Kept[], kids: boolean) {
  await db.$transaction(async tx => {
    await lockAll(tx, [userId]);
    const found = await tx.personInvite.findFirst({ where: { id, takerId: userId } });
    if (!found) return;
    await tx.personInvite.delete({ where: { id } });
    const offer = offerSchema.parse(found.offer), { people } = await pieces(tx, userId), same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const chosen = keep.flatMap(k => { const o = offer.people[k.at]; return o ? [{ ...o, kind: k.kind, gender: k.gender }] : []; }).sort((a, b) => Number(b.kind === "spouse") - Number(a.kind === "spouse"));
    let spouse = people.find(p => p.toYou === "spouse")?.id;
    for (const o of chosen) {
      const named = people.filter(p => same(p.name, o.name)), had = o.isGiver ? people.find(p => p.link === linkTo(userId, found.ownerId)) : named.length === 1 ? named[0] : undefined;
      if ((o.isGiver && !had) || (o.kind === "spouse" && spouse && spouse !== had?.id)) continue;
      const who = { id: had?.id ?? randomUUID(), name: had?.name ?? o.name };
      if (!had?.toYou) await tieOne(tx, userId, { who, kind: o.kind, gender: o.gender, together: false });
      if (o.kind === "spouse") spouse = who.id;
      else if (spouse && o.home && !had?.family) await tieOne(tx, userId, { of: spouse, who, kind: o.toSpouse === "spouse" ? null : o.toSpouse, gender: o.gender, together: true });
    }
    if (spouse && kids && offer.kids) await setKidsIn(tx, userId, spouse, offer.kids);
    await tidy(tx, userId);
  }, slow);
}
