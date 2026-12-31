import { createHash, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { planOwner, readPlan, shareState } from "@/features/shabbos/server/sharing";
import { offerTo, waiting } from "./connect";
import { MAX_TAGS } from "../lib/tags";
import { backOf, type Gender, type Kind } from "../lib/relations";
import { blank, cardOf, directory, MAX_RELATIONS, membersOf, savedSchema, toTell, unnamed, type Card, type Directory, type Family, type Person, type Saved } from "../lib/person";

export type Tx = Prisma.TransactionClient;
const MAX_PEOPLE = 400;
export const slow = { maxWait: 10_000, timeout: 20_000 };
/** One change at a time for each person. The same lock that chavrusas take. */
const lock = (tx: Tx, userId: string) => tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

/** A name for a connection that never gives away whose account it is. */
export const linkTo = (userId: string, otherId: string) => "with-" + createHash("sha256").update(`shares:${userId}:${otherId}`).digest("hex").slice(0, 24);

export async function pieces(tx: Tx, userId: string) {
  const account = { select: { id: true, displayName: true, avatarUrl: true, deletedAt: true } };
  const [rows, families, chavrusas, plans, shared, connections] = await Promise.all([
    tx.person.findMany({ where: { userId } }),
    tx.family.findMany({ where: { userId }, orderBy: { name: "asc" } }),
    tx.chavrusa.findMany({ where: { OR: [{ ownerId: userId }, { partnerId: userId }] }, orderBy: { createdAt: "asc" }, select: { id: true, subject: true, status: true, ownerId: true, partnerId: true, partnerName: true, owner: { select: { displayName: true, avatarUrl: true } }, partner: { select: { displayName: true, avatarUrl: true } } } }),
    // Days sort before words, and the shopping list is saved beside the plans as "shopping".
    tx.shabbosPlan.findMany({ where: { userId: await planOwner(userId), endsOn: { lt: "9" } }, orderBy: { endsOn: "desc" }, take: 60, select: { data: true, endsOn: true } }),
    shareState(userId),
    tx.connection.findMany({ where: { OR: [{ aId: userId }, { bId: userId }] }, select: { a: account, b: account } }),
  ]);
  const cards = rows.flatMap(r => { const read = savedSchema.safeParse(r.data); return read.success ? [read.data] : []; });
  const learning = chavrusas.map(c => {
    const isOwner = c.ownerId === userId, other = isOwner ? c.partner : c.owner;
    return { id: c.id, subject: c.subject, finished: c.status === "finished", account: isOwner ? c.partnerId : c.ownerId, avatar: other?.avatarUrl ?? null, name: other?.displayName?.trim() || (isOwner ? c.partnerName : "Your chavrusa") };
  });
  const friends = connections.map(c => c.a.id === userId ? c.b : c.a).filter(u => !u.deletedAt), isFriend = (id: string) => friends.some(f => f.id === id);
  const partners = shared.people.filter(p => !p.you);
  const sharing = [...partners.map(p => ({ id: linkTo(userId, p.id), account: p.id, name: p.name, avatar: p.avatar, plan: true, connected: isFriend(p.id) })),
    ...friends.filter(f => !partners.some(p => p.id === f.id)).map(f => ({ id: linkTo(userId, f.id), account: f.id, name: f.displayName?.trim() || "Someone", avatar: f.avatarUrl, plan: false, connected: true }))];
  const onPlans = plans.map(p => ({ endsOn: p.endsOn, guests: readPlan(p.data).meals.flatMap(m => m.host ? [] : m.guests), hosts: readPlan(p.data).meals.flatMap(m => m.host ? [m.host] : []) }));
  return { cards, onPlans, families: families.map((f): Family => ({ id: f.familyId, name: f.name, size: f.size })), people: directory({ cards, learning, sharing, plans: onPlans, today: new Date().toISOString().slice(0, 10) }) };
}
export async function load(userId: string): Promise<Directory> {
  const [{ people, families, onPlans }, shared] = await Promise.all([pieces(db, userId), shareState(userId)]);
  const [offer, invited] = await Promise.all([offerTo(userId, people), waiting(userId)]);
  for (const p of people) p.invited = invited.has(p.id);
  const guests = new Set(onPlans.flatMap(p => p.guests.map(g => g.id)));
  // A guest you both feed: what either of you wrote that they can't eat, and nothing else from the card.
  for (const other of guests.size ? shared.people.filter(p => !p.you) : []) for (const theirs of (await pieces(db, other.id)).people) {
    const told = toTell(theirs, other.name), ids = told ? [theirs.id, ...theirs.also].filter(id => guests.has(id)) : [];
    const mine = ids.length ? people.find(p => [p.id, ...p.also].some(id => ids.includes(id))) : undefined;
    if (told && mine) mine.told.push(told);
  }
  return { people, families, ...(offer ? { offer } : {}) };
}

export const write = (tx: Tx, userId: string, data: Saved) => tx.person.upsert({ where: { userId_personId: { userId, personId: data.id } }, create: { userId, personId: data.id, data }, update: { data } });
/** Everything saved about someone, with a change. Keeps what the app knows: their chavrusas, their family and their old ids. */
export const saved = (p: Person | undefined, card: Card, change: Partial<Pick<Saved, "family" | "relations" | "toYou" | "gender" | "apart">> = {}): Saved => ({ ...cardOf(card), family: p?.family ?? "", relations: p?.relations ?? [], toYou: p?.toYou ?? "", gender: p?.gender ?? "", apart: p?.apart ?? [], ...change, chavrusas: p ? [...p.learning.map(l => l.id), ...(p.link ? [p.link] : [])] : [], also: p?.also.slice(0, 200) ?? [], removed: "" });
/** Nobody is a family by themselves: that household goes away, and so does one nobody is in. */
export async function tidy(tx: Tx, userId: string) {
  const { people, families } = await pieces(tx, userId);
  for (const f of families) {
    const members = membersOf(people, f);
    if (members.length && f.size > 1) continue;
    for (const p of members) await write(tx, userId, saved(p, p, { family: "" }));
    await tx.family.deleteMany({ where: { userId, familyId: f.id } });
  }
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
    // A link made from this card, and offers that could have this name in them.
    await tx.personInvite.deleteMany({ where: { ownerId: userId, OR: [{ personId }, { takerId: { not: null } }] } });
    const ids = new Set([p.id, ...p.also]), on = onPlans.filter(x => [...x.guests, ...x.hosts].some(g => ids.has(g.id))).map(x => x.endsOn).sort().at(-1);
    const family = (await tx.family.findMany({ where: { userId, familyId: p.family || "none" } }))[0], alone = { family: "", relations: [] as Saved["relations"], toYou: "", gender: "", apart: [] as string[] } as const;
    if (family) await tx.family.update({ where: { userId_familyId: { userId, familyId: family.familyId } }, data: { size: Math.max(1, family.size - 1) } });
    for (const o of people) if (o.id !== p.id && o.relations.some(r => r.id === p.id)) await write(tx, userId, saved(o, o, { relations: o.relations.filter(r => r.id !== p.id) }));
    if (p.learning.length || p.link) await write(tx, userId, saved(p, blank(p.id, p.name), alone));
    // Their name is still on old meals, so remember not to bring them back from there.
    else if (on) await write(tx, userId, { ...saved(p, blank(p.id, p.name), alone), removed: on });
    else await tx.person.deleteMany({ where: { userId, personId } });
    await tidy(tx, userId);
  }, slow);
}

const newFamily = (tx: Tx, userId: string, name: string, size: number) => tx.family.create({ data: { userId, familyId: randomUUID(), name: name.slice(0, 120), size } });
const setSize = (tx: Tx, userId: string, familyId: string, size: number) => tx.family.update({ where: { userId_familyId: { userId, familyId } }, data: { size: Math.min(30, Math.max(1, size)) } });

export interface Relating { /** Whose relative it is. Left out: the one whose list this is. */ of?: string; who: { id: string; name: string }; /** What `who` is to them. Null: nothing after all. */ kind: Kind | null; gender: Gender; /** They live and come together. */ together: boolean; /** Said to be nothing to each other, so it isn't suggested again. */ apart?: boolean }
/** Says who people are to each other, all of it or none of it. */
export async function relate(userId: string, ties: readonly Relating[]) {
  await db.$transaction(async tx => { await lock(tx, userId); for (const tie of ties) await tieOne(tx, userId, tie); if (ties.some(t => !t.kind)) await tx.personInvite.deleteMany({ where: { ownerId: userId, takerId: { not: null } } }); await tidy(tx, userId); }, slow);
}
/** Both cards change together, so it reads right from either one. */
export async function tieOne(tx: Tx, userId: string, { of, who, kind, gender, together, apart }: Relating) {
  const { cards, people, families } = await pieces(tx, userId), b = people.find(p => p.id === who.id), bCard = b ?? blank(who.id, who.name);
  if (cards.length + 2 > MAX_PEOPLE) throw new ApiRouteError("Too many people", 409);
  const known = (p: Person | undefined, id: string) => { const rest = (p?.apart ?? []).filter(x => x !== id); return apart && !kind ? [...rest, id].slice(-200) : rest; };
  if (!of) return void await write(tx, userId, saved(b, bCard, { toYou: kind ?? "", apart: known(b, "you"), ...(gender ? { gender } : {}) }));
  const a = people.find(p => p.id === of);
  if (!a || a.id === who.id) throw new ApiRouteError("Person not found", 404);
  const without = (p: Person | undefined, id: string) => (p?.relations ?? []).filter(r => r.id !== id);
  if (kind === "spouse" && [without(a, who.id), without(b, a.id)].some(all => all.some(r => r.kind === "spouse"))) throw new ApiRouteError("Already married", 409);
  if (kind && [a, b].some(p => (p?.relations.length ?? 0) >= MAX_RELATIONS)) throw new ApiRouteError("Too many relatives", 409);
  let family = a.family;
  if (together && !(family && family === b?.family)) {
    const theirs = b?.family ? families.find(f => f.id === b.family) : undefined, mine = families.find(f => f.id === family);
    // A husband and wife who were each down with their own kids are one household now.
    if (mine && theirs) {
      await setSize(tx, userId, mine.id, mine.size + theirs.size);
      for (const p of membersOf(people, theirs)) if (p.id !== who.id) await write(tx, userId, saved(p, p, { family: mine.id }));
      await tx.family.deleteMany({ where: { userId, familyId: theirs.id } });
    } else if (mine) await setSize(tx, userId, mine.id, mine.size + ((kind === "child" || kind === "stepchild") && unnamed(mine, membersOf(people, mine).length) > 0 ? 0 : 1)); // a child with a name now was one of the kids
    else if (theirs) { family = theirs.id; await setSize(tx, userId, theirs.id, theirs.size + 1); }
    else family = (await newFamily(tx, userId, a.name, 2)).familyId;
  }
  const isLeaving = !together && !!family && family === b?.family;
  if (isLeaving) await setSize(tx, userId, family, families.find(f => f.id === family)!.size - 1);
  const opposite: Gender = gender === "m" ? "f" : gender === "f" ? "m" : "";
  await write(tx, userId, saved(a, a, { family, apart: known(a, who.id), relations: [...without(a, who.id), ...(kind ? [{ id: who.id, kind }] : [])], ...(kind === "spouse" && !a.gender ? { gender: opposite } : {}) }));
  await write(tx, userId, saved(b, bCard, { apart: known(b, a.id), family: together ? family : isLeaving ? "" : b?.family ?? "", relations: [...without(b, a.id), ...(kind ? [{ id: a.id, kind: backOf(kind) }] : [])], ...(gender ? { gender } : {}) }));
}
/** How many kids they have who don't have a card. */
export async function setKids(userId: string, personId: string, kids: number) {
  await db.$transaction(async tx => { await lock(tx, userId); await setKidsIn(tx, userId, personId, kids); await tidy(tx, userId); }, slow);
}
export async function setKidsIn(tx: Tx, userId: string, personId: string, kids: number) {
  const { people, families } = await pieces(tx, userId), p = people.find(x => x.id === personId), family = families.find(f => f.id === p?.family);
  if (!p) throw new ApiRouteError("Person not found", 404);
  if (family) await setSize(tx, userId, family.id, membersOf(people, family).length + kids);
  else if (kids) await write(tx, userId, saved(p, p, { family: (await newFamily(tx, userId, p.name, 1 + kids)).familyId }));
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
