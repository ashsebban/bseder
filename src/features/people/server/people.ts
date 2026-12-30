import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { planOwner, readPlan, shareState } from "@/features/shabbos/server/sharing";
import { MAX_TAGS } from "../lib/tags";
import { blank, cardOf, directory, savedSchema, type Card, type Directory, type Family, type Person, type Saved } from "../lib/person";

type Tx = Prisma.TransactionClient;
const MAX_PEOPLE = 400;
const slow = { maxWait: 10_000, timeout: 20_000 };
/** One change at a time for each person. The same lock that chavrusas take. */
const lock = (tx: Tx, userId: string) => tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

async function pieces(tx: Tx, userId: string) {
  const [rows, families, chavrusas, plans, shared] = await Promise.all([
    tx.person.findMany({ where: { userId } }),
    tx.family.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    tx.chavrusa.findMany({ where: { OR: [{ ownerId: userId }, { partnerId: userId }] }, orderBy: { createdAt: "asc" }, select: { id: true, subject: true, status: true, ownerId: true, partnerId: true, partnerName: true, owner: { select: { displayName: true, avatarUrl: true } }, partner: { select: { displayName: true, avatarUrl: true } } } }),
    // Days sort before words, and the shopping list is saved beside the plans as "shopping".
    tx.shabbosPlan.findMany({ where: { userId: await planOwner(userId), endsOn: { lt: "9" } }, orderBy: { endsOn: "desc" }, take: 60, select: { data: true, endsOn: true } }),
    shareState(userId),
  ]);
  const cards = rows.flatMap(r => { const read = savedSchema.safeParse(r.data); return read.success ? [read.data] : []; });
  const learning = chavrusas.map(c => {
    const isOwner = c.ownerId === userId, other = isOwner ? c.partner : c.owner;
    return { id: c.id, subject: c.subject, finished: c.status === "finished", account: isOwner ? c.partnerId : c.ownerId, avatar: other?.avatarUrl ?? null, name: other?.displayName?.trim() || (isOwner ? c.partnerName : "Your chavrusa") };
  });
  // A name for this connection that never gives away whose account it is.
  const sharing = shared.people.filter(p => !p.you).map(p => ({ id: "with-" + createHash("sha256").update(`shares:${userId}:${p.id}`).digest("hex").slice(0, 24), account: p.id, name: p.name, avatar: p.avatar }));
  const onPlans = plans.map(p => ({ endsOn: p.endsOn, guests: readPlan(p.data).meals.flatMap(m => m.host ? [] : m.guests), hosts: readPlan(p.data).meals.flatMap(m => m.host ? [m.host] : []) }));
  return { cards, onPlans, families: families.map((f): Family => ({ id: f.familyId, name: f.name, size: f.size })), people: directory({ cards, learning, sharing, plans: onPlans, today: new Date().toISOString().slice(0, 10) }) };
}
export async function load(userId: string): Promise<Directory> {
  const { people, families } = await pieces(db, userId);
  return { people, families };
}

const write = (tx: Tx, userId: string, data: Saved) => tx.person.upsert({ where: { userId_personId: { userId, personId: data.id } }, create: { userId, personId: data.id, data }, update: { data } });
/** Everything saved about someone, with a change. Keeps what the app knows: their chavrusas, their family and their old ids. */
const saved = (p: Person | undefined, card: Card, family = p?.family ?? ""): Saved => ({ ...cardOf(card), family, chavrusas: p ? [...p.learning.map(l => l.id), ...(p.shares ? [p.shares] : [])] : [], also: p?.also.slice(0, 200) ?? [], removed: "" });
/** A family nobody is in any more goes away. */
async function tidy(tx: Tx, userId: string) {
  const { cards, families } = await pieces(tx, userId), used = new Set(cards.map(c => c.family));
  await tx.family.deleteMany({ where: { userId, familyId: { in: families.filter(f => !used.has(f.id)).map(f => f.id) } } });
}

export async function save(userId: string, card: Card) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { cards, people } = await pieces(tx, userId);
    if (cards.length >= MAX_PEOPLE && !cards.some(c => c.id === card.id)) throw new ApiRouteError("Too many people", 409);
    await write(tx, userId, saved(people.find(p => p.id === card.id), card));
  }, slow);
}

/** Puts a tag on people, or takes it off. */
export async function setTag(userId: string, tag: string, ids: string[], on: boolean) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { cards, people } = await pieces(tx, userId), who = people.filter(p => ids.includes(p.id) && p.tags.includes(tag) !== on);
    if (cards.length + who.length > MAX_PEOPLE) throw new ApiRouteError("Too many people", 409);
    if (on && who.some(p => p.tags.length >= MAX_TAGS)) throw new ApiRouteError("Too many tags", 409);
    for (const p of who) await write(tx, userId, saved(p, { ...p, tags: on ? [...p.tags, tag] : p.tags.filter(t => t !== tag) }));
  }, slow);
}

/** Clears everything written about them. Someone you learn or share a plan with stays, because that does. */
export async function remove(userId: string, personId: string) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { people, onPlans } = await pieces(tx, userId), p = people.find(x => x.id === personId);
    if (!p) return;
    const ids = new Set([p.id, ...p.also]), on = onPlans.filter(x => [...x.guests, ...x.hosts].some(g => ids.has(g.id))).map(x => x.endsOn).sort().at(-1);
    if (p.learning.length || p.shares) await write(tx, userId, saved(p, blank(p.id, p.name), ""));
    // Their name is still on old meals, so remember not to bring them back from there.
    else if (on) await write(tx, userId, { ...saved(p, blank(p.id, p.name), ""), removed: on });
    else await tx.person.deleteMany({ where: { userId, personId } });
    await tidy(tx, userId);
  }, slow);
}

/** Sets who is in a family. Anyone new to People gets a card. */
export async function setFamily(userId: string, family: Family, members: { id: string; name: string }[]) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { cards, people, families } = await pieces(tx, userId);
    if (cards.length + members.length > MAX_PEOPLE || (families.length >= MAX_PEOPLE && !families.some(f => f.id === family.id))) throw new ApiRouteError("Too many people", 409);
    const isIn = new Set(members.map(m => m.id));
    for (const p of people) if (p.family === family.id && !isIn.has(p.id)) await write(tx, userId, saved(p, p, ""));
    for (const m of members) { const p = people.find(x => x.id === m.id); await write(tx, userId, saved(p, p ?? blank(m.id, m.name), family.id)); }
    const data = { name: family.name, size: Math.max(family.size, isIn.size) };
    await tx.family.upsert({ where: { userId_familyId: { userId, familyId: family.id } }, create: { userId, familyId: family.id, ...data }, update: data });
    await tidy(tx, userId);
  }, slow);
}

/** A chavrusa started from someone's card belongs to that card. */
export async function linkChavrusa(tx: Tx, userId: string, personId: string, name: string, chavrusaId: string) {
  const p = (await pieces(tx, userId)).people.find(x => x.id === personId), now = saved(p, p ?? blank(personId, name));
  await write(tx, userId, { ...now, chavrusas: [...new Set([...now.chavrusas, chavrusaId])] });
}

/** What someone calls the people they learn with, and the pictures they gave them, by chavrusa. */
export async function cardsFor(userId: string, chavrusaIds: string[]): Promise<Map<string, { name: string; photo: string }>> {
  if (!chavrusaIds.length) return new Map();
  const rows = await db.person.findMany({ where: { userId, OR: chavrusaIds.map(id => ({ data: { path: "$.chavrusas", array_contains: id } })) }, select: { data: true } });
  return new Map(rows.flatMap(r => { const read = savedSchema.safeParse(r.data); return read.success ? read.data.chavrusas.map((id): [string, { name: string; photo: string }] => [id, { name: read.data.name, photo: read.data.photo }]) : []; }));
}
