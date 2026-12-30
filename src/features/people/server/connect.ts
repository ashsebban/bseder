import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { shareState } from "@/features/shabbos/server/sharing";
import { offerFor, offerSchema, type Offer } from "../lib/offer";
import { kindToYou, type Person } from "../lib/person";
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
/** Offers someone their family. For someone already here with you it goes straight to them. Otherwise it answers with a link for one person, for a week. */
export async function invite(userId: string, personId: string, give: readonly string[], kids: boolean): Promise<string | undefined> {
  const { people, families } = await pieces(db, userId), p = people.find(x => x.id === personId);
  if (!p) throw new ApiRouteError("Person not found", 404);
  const offer = offerSchema.parse(offerFor(p, people, families, await giver(userId), new Set(give), kids)), expiresAt = new Date(Date.now() + WEEK);
  const put = (data: { tokenHash: string | null; takerId: string | null }) => db.personInvite.upsert({ where: { ownerId_personId: { ownerId: userId, personId } }, create: { ownerId: userId, personId, offer, expiresAt, ...data }, update: { offer, expiresAt, ...data } });
  if (p.joined) {
    const takerId = await accountOf(userId, p);
    if (!takerId || !offer.people.length) throw new ApiRouteError("Nothing to offer", 409);
    await put({ tokenHash: null, takerId });
    return undefined;
  }
  await db.personInvite.deleteMany({ where: { ownerId: userId, takerId: null, expiresAt: { lte: new Date() } } });
  if (await db.personInvite.count({ where: { ownerId: userId, takerId: null, NOT: { personId } } }) >= MAX_WAITING) throw new ApiRouteError("Too many invites", 409);
  const token = randomBytes(24).toString("base64url");
  await put({ tokenHash: hash(token), takerId: null });
  return token;
}
/** Whose account a card belongs to: someone connected, on the same plan, or a chavrusa. */
async function accountOf(userId: string, p: Person): Promise<string | undefined> {
  const [friends, shared, chavrusas] = await Promise.all([db.connection.findMany({ where: { OR: [{ aId: userId }, { bId: userId }] } }), shareState(userId), db.chavrusa.findMany({ where: { id: { in: p.learning.map(l => l.id) } }, select: { ownerId: true, partnerId: true } })]);
  return [...friends.map(c => c.aId === userId ? c.bId : c.aId), ...shared.people.filter(x => !x.you).map(x => x.id)].find(id => linkTo(userId, id) === p.link)
    ?? chavrusas.map(c => c.ownerId === userId ? c.partnerId : c.ownerId).find(id => id !== null) ?? undefined;
}
export const uninvite = (userId: string, personId: string) => db.personInvite.deleteMany({ where: { ownerId: userId, personId } });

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
  if (!link) return;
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
export const waiting = async (userId: string) => new Set((await db.personInvite.findMany({ where: { ownerId: userId, OR: [{ takerId: { not: null } }, { expiresAt: { gt: new Date() } }] }, select: { personId: true } })).map(i => i.personId));

export interface Kept { /** Which one of the offered. */ at: number; kind: Kind; gender: Gender }
/** Puts the ones they kept in their own People. Someone they already have by that name is that person, and what they wrote themselves stays. */
export async function answer(userId: string, id: string, keep: readonly Kept[], kids: boolean) {
  await db.$transaction(async tx => {
    await lockAll(tx, [userId]);
    const found = await tx.personInvite.findFirst({ where: { id, takerId: userId } });
    if (!found) return;
    await tx.personInvite.delete({ where: { id } });
    const offer = offerSchema.parse(found.offer), { people } = await pieces(tx, userId), same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const theirSpouse = people.find(p => p.toYou === "spouse")?.id, kept = new Map<number, { id: string; name: string; gender: Gender; hadHome: boolean }>(), word = new Map(keep.map(k => [k.at, k]));
    for (const [at, o] of offer.people.entries()) {
      const k = word.get(at);
      if (!k) continue;
      const named = people.filter(p => same(p.name, o.name)), had = o.isGiver ? people.find(p => p.link && p.link === linkTo(userId, found.ownerId)) ?? (named.length === 1 ? named[0] : undefined) : named.length === 1 ? named[0] : undefined;
      if (k.kind === "spouse" && theirSpouse && theirSpouse !== had?.id) continue;
      if (had && [...kept.values()].some(x => x.id === had.id)) continue; // two of one name, and only one of them is here
      const who = { id: had?.id ?? randomUUID(), name: had?.name ?? o.name };
      kept.set(at, { ...who, gender: k.gender, hadHome: !!had?.family });
      // A sister's husband needs no word of his own, unless it was changed: it follows once they are related to each other.
      if (!had?.toYou) await tieOne(tx, userId, { who, kind: o.follows && k.kind === o.kind ? null : k.kind, gender: k.gender, together: false });
    }
    const homes = offer.homes.map(h => ({ ...h, who: h.who.filter(at => kept.has(at)) })).filter(h => h.who.length && !h.who.some(at => kept.get(at)!.hadHome));
    const isHome = (a: number, b: number) => homes.some(h => h.who.includes(a) && h.who.includes(b));
    const already = new Set(people.flatMap(p => p.relations.map(r => `${p.id} ${r.id}`)));
    for (const { a, b, kind } of offer.ties) {
      const x = kept.get(a), y = kept.get(b);
      if (!x || !y || x.id === y.id || already.has(`${x.id} ${y.id}`)) continue;
      const together = isHome(a, b);
      // One home they had already isn't taken apart, and nobody gets a second husband or wife.
      if (kind === "spouse" && (await pieces(tx, userId)).people.some(p => (p.id === x.id || p.id === y.id) && p.relations.some(r => r.kind === "spouse"))) continue;
      await tieOne(tx, userId, { of: x.id, who: y, kind, gender: y.gender, together: together || (x.hadHome && y.hadHome && people.find(p => p.id === x.id)?.family === people.find(p => p.id === y.id)?.family) });
    }
    for (const h of homes) if (h.kids && (!h.isOwn || (kids && h.who.some(at => word.get(at)!.kind === "spouse")))) await setKidsIn(tx, userId, kept.get(h.isOwn ? h.who.find(at => word.get(at)!.kind === "spouse")! : h.who[0]!)!.id, h.kids);
    const now = (await pieces(tx, userId)).people;
    for (const [at, k] of kept) if (!kindToYou(now.find(p => p.id === k.id)!)) await tieOne(tx, userId, { who: k, kind: word.get(at)!.kind, gender: k.gender, together: false });
    await tidy(tx, userId);
  }, slow);
}
