import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { shareState } from "@/features/shabbos/server/sharing";
import { ApiRouteError } from "@/lib/api-route";
import { db } from "@/lib/db";
import { BESEDER_BOOKS } from "../content/beseder-books";
import { isCover, isLettering } from "../content/covers";
import { SAMPLES } from "../content/samples";
import { fits, MAX_BOOKS, seenBySchema, withDishes, type BookAction, type Cookbook, type SeenBy } from "../lib/books";
import { recipeSchema, type Recipe } from "../lib/recipe";

type Tx = Prisma.TransactionClient;
export interface Kitchen { recipes: Recipe[]; cookbooks: Cookbook[]; /** Someone shares their Shabbos plan, so who sees what matters. */ isSharing: boolean; /** To put on a cookbook they publish. */ name: string; isAdmin: boolean }
/** Browse shows the newest this many. More than that needs pages of results (docs/COOKBOOK.md). */
const MAX_BROWSE = 60;
/** How many cookbooks by others one person can add. */
const MAX_KEPT = 100;
/** Anything unexpected counts as private. */
const seen = (value: string): SeenBy => seenBySchema.catch("me").parse(value);
const idsIn = (value: unknown) => z.array(z.string()).catch([]).parse(value);
const keptBy = async (userId: string) => (await db.cookbookAdd.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { cookbookId: true } })).map(a => a.cookbookId);

const visible = (userId: string, people: readonly { id: string; you?: boolean }[]) => ({ OR: [{ userId }, { userId: { in: people.filter(p => !p.you).map(p => p.id) }, seenBy: "shared" }] });
/** Published, or published once and added before it was taken down. A cookbook that turned private, or that an admin hid, is gone for everyone. */
const open = (kept: readonly string[]) => ({ seenBy: "shared", hiddenAt: null, byline: { not: null }, user: { deletedAt: null }, OR: [{ publishedAt: { not: null } }, { id: { in: [...kept] } }] });
/** Their own, shared with them, Beseder's, or in a cookbook they can open. */
export async function canSee(userId: string, recipeId: string): Promise<boolean> {
  if (SAMPLES.some(s => s.id === recipeId)) return true;
  if (await db.recipe.count({ where: { id: recipeId, ...visible(userId, (await shareState(userId)).people) } })) return true;
  const row = await db.recipe.findUnique({ where: { id: recipeId }, select: { userId: true, seenBy: true } });
  if (row?.seenBy !== "shared") return false;
  const books = await db.cookbook.findMany({ where: { userId: row.userId, ...open(await keptBy(userId)) }, select: { recipeIds: true } });
  return books.some(b => idsIn(b.recipeIds).includes(recipeId));
}

/**
 * Everything this person can see: theirs, what is shared by the people on their Shabbos plan, what is in Browse, and what they added from there.
 * Their own come first. `also` is a cookbook someone sent them a link to, which can be older than what Browse shows.
 */
export async function kitchen(user: { id: string; isAdmin: boolean; displayName: string | null }, also?: string): Promise<Kitchen> {
  const userId = user.id, [{ people }, kept] = await Promise.all([shareState(userId), keptBy(userId)]);
  const names = new Map(people.map(p => [p.id, p.you ? "you" : p.name]));
  // Someone they share a plan with is never a stranger, even when their cookbook is published.
  const where = visible(userId, people), far = { ...open(kept), userId: { notIn: people.map(p => p.id) }, ...(user.isAdmin ? { hiddenAt: undefined } : {}) };
  const [rows, books, newest, asked] = await Promise.all([
    db.recipe.findMany({ where, orderBy: { createdAt: "desc" } }),
    db.cookbook.findMany({ where, orderBy: { createdAt: "desc" } }),
    db.cookbook.findMany({ where: { ...far, publishedAt: { not: null } }, orderBy: { publishedAt: "desc" }, take: MAX_BROWSE }),
    db.cookbook.findMany({ where: { ...far, id: { in: also ? [...kept, also] : kept } } }),
  ]);
  const farBooks = [...new Map([...asked, ...newest].map(b => [b.id, b])).values()];
  // Only what its own writer put in: nobody can publish someone else's recipe.
  const farRows = farBooks.length ? await db.recipe.findMany({ where: { id: { in: [...new Set(farBooks.flatMap(b => idsIn(b.recipeIds)))] }, userId: { in: farBooks.map(b => b.userId) }, seenBy: "shared" } }) : [];
  const writers = new Map(farRows.map(r => [r.id, r.userId])), bylines = new Map<string, string>();
  for (const b of farBooks) for (const id of idsIn(b.recipeIds)) if (writers.get(id) === b.userId && !bylines.has(id)) bylines.set(id, b.byline!);
  const read = (row: (typeof rows)[number], from: string, isFar: boolean) => {
    const parsed = recipeSchema.safeParse(row.data);
    return parsed.success ? [{ ...parsed.data, id: row.id, from, seenBy: seen(row.seenBy), origin: row.basedOn, ...(isFar && { far: true }) }] : [];
  };
  const saved = rows.flatMap(row => read(row, names.get(row.userId)!, false)), others = farRows.flatMap(row => bylines.has(row.id) ? read(row, bylines.get(row.id)!, true) : []);
  const dishes = [...saved.filter(r => r.from === "you"), ...saved.filter(r => r.from !== "you"), ...others, ...SAMPLES.map(s => ({ ...s, origin: null }))], ids = dishes.map(d => d.id);
  const [counts, mine, adds] = await Promise.all([
    db.recipeStar.groupBy({ by: ["recipeId"], where: { recipeId: { in: ids } }, _count: { recipeId: true } }),
    db.recipeStar.findMany({ where: { userId, recipeId: { in: ids } }, select: { recipeId: true } }),
    db.cookbookAdd.groupBy({ by: ["cookbookId"], where: { cookbookId: { in: [...BESEDER_BOOKS, ...books, ...farBooks].map(b => b.id) } }, _count: { cookbookId: true } }),
  ]);
  const stars = new Map(counts.map(c => [c.recipeId, c._count.recipeId])), starred = new Set(mine.map(s => s.recipeId)), total = new Map(adds.map(a => [a.cookbookId, a._count.cookbookId]));
  const titles = new Map(dishes.map(({ id, title, from }) => [id, { id, title, from }]));
  // Only what they can see: a recipe that turned private doesn't give away its name.
  const recipes: Recipe[] = dishes.map(({ origin, ...d }) => ({ ...d, ...(origin && titles.has(origin) ? { basedOn: titles.get(origin)! } : {}), stars: stars.get(d.id) ?? 0, starred: starred.has(d.id) }));
  const byId = new Map(recipes.map(r => [r.id, r]));
  const bookOf = (b: (typeof books)[number], from: string, isFar: boolean): Cookbook => {
    const book = { id: b.id, name: b.name, cover: isCover(b.cover) ? b.cover : "gingham" as const, lettering: isLettering(b.lettering) ? b.lettering : "classic" as const, seenBy: seen(b.seenBy), from, about: b.about, kept: isFar && kept.includes(b.id), adds: total.get(b.id) ?? 0, isPublished: !!b.publishedAt, isHidden: !!b.hiddenAt, ...(isFar && { far: true }) };
    // Someone else's dish can become private after it was put in, so the rule is checked on the way out too.
    return { ...book, recipeIds: idsIn(b.recipeIds).filter(i => { const dish = byId.get(i); return !!dish && fits(dish, book) && (!isFar || writers.get(i) === b.userId); }) };
  };
  const cookbooks = books.map(b => bookOf(b, names.get(b.userId)!, false));
  const beseders: Cookbook[] = BESEDER_BOOKS.map(b => ({ ...b, from: "sample", seenBy: "shared", kept: kept.includes(b.id), adds: total.get(b.id) ?? 0, far: true, isPublished: true }));
  // The ones they added come first, the newest at the front. An empty one in Browse is no use to anyone.
  const place = (id: string) => kept.includes(id) ? kept.indexOf(id) : kept.length;
  const browse = [...farBooks.map(b => bookOf(b, b.byline!, true)).filter(b => b.recipeIds.length), ...beseders].sort((a, b) => place(a.id) - place(b.id));
  return { recipes, cookbooks: [...cookbooks.filter(b => b.from === "you"), ...cookbooks.filter(b => b.from !== "you"), ...browse], isSharing: people.length > 1, name: user.displayName?.trim() ?? "", isAdmin: user.isAdmin };
}

/** One change at a time for each person, so a dish can't turn private while it is being put in a shared cookbook. */
const lock = (tx: Tx, userId: string) => tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
async function takeOut(tx: Tx, userId: string, recipeId: string, onlyShared: boolean) {
  for (const book of await tx.cookbook.findMany({ where: { userId, ...(onlyShared ? { seenBy: "shared" } : {}) } })) {
    const now = idsIn(book.recipeIds);
    if (now.includes(recipeId)) await tx.cookbook.update({ where: { id: book.id }, data: { recipeIds: withDishes(now, [], [recipeId]) } });
  }
}

/** Only their own, whoever else can see it. A dish that turns private leaves their shared cookbooks. */
export async function changeRecipe(userId: string, id: string, data: Prisma.InputJsonValue, seenBy?: SeenBy) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { count } = await tx.recipe.updateMany({ where: { id, userId }, data: { data, ...(seenBy ? { seenBy } : {}) } });
    if (!count) throw new ApiRouteError("Recipe not found", 404);
    if (seenBy === "me") await takeOut(tx, userId, id, true);
  });
}
export async function removeRecipe(userId: string, id: string) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const { count } = await tx.recipe.deleteMany({ where: { id, userId } });
    if (!count) throw new ApiRouteError("Recipe not found", 404);
    await tx.recipeStar.deleteMany({ where: { recipeId: id } });
    await takeOut(tx, userId, id, false);
  });
}
export async function star(userId: string, recipeId: string, on: boolean) {
  if (!on) { await db.recipeStar.deleteMany({ where: { userId, recipeId } }); return; }
  if (!await canSee(userId, recipeId)) throw new ApiRouteError("Recipe not found", 404);
  await db.recipeStar.upsert({ where: { userId_recipeId: { userId, recipeId } }, create: { userId, recipeId }, update: {} });
}

/** Puts a cookbook by someone else in their kitchen, with every dish in it, or takes it out. */
async function keep(userId: string, cookbookId: string, on: boolean) {
  if (!on) { await db.cookbookAdd.deleteMany({ where: { userId, cookbookId } }); return cookbookId; }
  const kept = await keptBy(userId);
  if (!BESEDER_BOOKS.some(b => b.id === cookbookId) && !await db.cookbook.count({ where: { id: cookbookId, userId: { not: userId }, ...open(kept) } })) throw new ApiRouteError("Cookbook not found", 404);
  if (kept.length >= MAX_KEPT && !kept.includes(cookbookId)) throw new ApiRouteError("Your shelf is full", 409);
  await db.cookbookAdd.upsert({ where: { userId_cookbookId: { userId, cookbookId } }, create: { userId, cookbookId }, update: {} });
  return cookbookId;
}
/** Puts one of their cookbooks in Browse. Only their own dishes go out, and a private one has to be shared first. */
async function publish(userId: string, { id, byline, about, credits, share }: Extract<BookAction, { action: "publish" }>) {
  await db.$transaction(async tx => {
    await lock(tx, userId);
    const book = await tx.cookbook.findFirst({ where: { id, userId } });
    if (!book) throw new ApiRouteError("Cookbook not found", 404);
    if (book.hiddenAt) throw new ApiRouteError("This cookbook was taken down", 403);
    const dishes = await tx.recipe.findMany({ where: { userId, id: { in: idsIn(book.recipeIds) } } }), own = new Set(dishes.map(d => d.id));
    if (!dishes.length) throw new ApiRouteError("There is nothing of yours in it", 409);
    if (!share && dishes.some(d => d.seenBy !== "shared")) throw new ApiRouteError("A private dish can’t be in a published cookbook", 409);
    const said = new Map(credits.map(c => [c.id, c.credit]));
    for (const d of dishes) {
      const { credit: before, ...data } = d.data as Prisma.JsonObject, credit = said.get(d.id) ?? before;
      if (d.seenBy !== "shared" || credit !== before) await tx.recipe.update({ where: { id: d.id }, data: { seenBy: "shared", data: { ...data, ...(credit ? { credit } : {}) } as Prisma.InputJsonObject } });
    }
    await tx.cookbook.update({ where: { id }, data: { byline, about, seenBy: "shared", publishedAt: book.publishedAt ?? new Date(), recipeIds: idsIn(book.recipeIds).filter(i => own.has(i)) } });
  });
  return id;
}
/** Goes to the admin page with the messages. */
export async function report(from: { id: string; email: string }, id: string, why: string) {
  const book = await db.cookbook.findFirst({ where: { id, userId: { not: from.id }, ...open(await keptBy(from.id)) } });
  if (!book) throw new ApiRouteError("Cookbook not found", 404);
  await db.contactMessage.create({ data: { email: from.email, message: `About the cookbook “${book.name}” by ${book.byline}:\n\n${why}\n\nTo look at it or hide it, open /cookbook?tab=browse&book=${id}` } });
}
/** Changes one of their own cookbooks, or keeps someone else's, and answers with its id. */
export async function changeBook(user: Parameters<typeof kitchen>[0], body: Exclude<BookAction, { action: "report" }>): Promise<string | undefined> {
  const userId = user.id;
  if (body.action === "hide") {
    if (!user.isAdmin) throw new ApiRouteError("Cookbook not found", 404);
    await db.cookbook.updateMany({ where: { id: body.id }, data: { hiddenAt: body.on ? new Date() : null } });
    return body.id;
  }
  if (body.action === "keep") return keep(userId, body.id, body.on);
  if (body.action === "publish") return publish(userId, body);
  // Whoever added it keeps it. Making it private or deleting it takes it back from them too.
  if (body.action === "unpublish") { await db.cookbook.updateMany({ where: { id: body.id, userId }, data: { publishedAt: null } }); return body.id; }
  const canSee = new Set(body.action === "add" || body.action === "dishes" ? (await kitchen(user)).recipes.map(r => r.id) : []);
  return db.$transaction(async tx => {
    await lock(tx, userId);
    if (body.action === "remove") { if ((await tx.cookbook.deleteMany({ where: { id: body.id, userId } })).count) await tx.cookbookAdd.deleteMany({ where: { cookbookId: body.id } }); return undefined; }
    const now = body.action === "add" ? null : await tx.cookbook.findFirst({ where: { id: body.id, userId } });
    if (body.action !== "add" && !now) throw new ApiRouteError("Cookbook not found", 404);
    if (body.action === "add" && await tx.cookbook.count({ where: { userId } }) >= MAX_BOOKS) throw new ApiRouteError("Your shelf is full", 409);
    const next = {
      name: body.action === "dishes" ? now!.name : body.name,
      cover: body.action === "dishes" ? now!.cover : body.cover,
      lettering: body.action === "dishes" ? now!.lettering : body.lettering,
      seenBy: body.action === "dishes" ? seen(now!.seenBy) : body.seenBy,
      recipeIds: body.action === "add" ? withDishes([], body.recipeIds.filter(i => canSee.has(i)), []) : body.action === "dishes" ? withDishes(idsIn(now!.recipeIds), body.add.filter(i => canSee.has(i)), body.remove) : idsIn(now!.recipeIds),
    };
    // Only their own dishes go in one that anyone can see.
    if (now?.publishedAt && next.seenBy === "shared") next.recipeIds = (own => next.recipeIds.filter(i => own.has(i)))(new Set((await tx.recipe.findMany({ where: { userId, id: { in: next.recipeIds } }, select: { id: true } })).map(r => r.id)));
    if (next.seenBy === "shared") {
      const hidden = { id: { in: next.recipeIds }, userId, seenBy: { not: "shared" } };
      if (body.share) await tx.recipe.updateMany({ where: hidden, data: { seenBy: "shared" } });
      else if (await tx.recipe.count({ where: hidden })) throw new ApiRouteError("A private dish can’t be in a shared cookbook", 409);
    }
    const saved = now ? await tx.cookbook.update({ where: { id: now.id }, data: { ...next, ...(next.seenBy === "me" && { publishedAt: null }) } }) : await tx.cookbook.create({ data: { userId, ...next } });
    return saved.id;
  });
}
