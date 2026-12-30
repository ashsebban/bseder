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
export interface Kitchen { recipes: Recipe[]; cookbooks: Cookbook[]; /** Someone shares their Shabbos plan, so who sees what matters. */ isSharing: boolean }
/** Anything unexpected counts as private. */
const seen = (value: string): SeenBy => seenBySchema.catch("me").parse(value);
const idsIn = (value: unknown) => z.array(z.string()).catch([]).parse(value);

const visible = (userId: string, people: readonly { id: string; you?: boolean }[]) => ({ OR: [{ userId }, { userId: { in: people.filter(p => !p.you).map(p => p.id) }, seenBy: "shared" }] });
/** Their own, shared with them, or Beseder's. */
export const canSee = async (userId: string, recipeId: string) => SAMPLES.some(s => s.id === recipeId)
  || await db.recipe.count({ where: { id: recipeId, ...visible(userId, (await shareState(userId)).people) } }) > 0;

/** Everything this person can see: theirs, what is shared by the people on their Shabbos plan, and Beseder's. Their own come first. */
export async function kitchen(userId: string): Promise<Kitchen> {
  const { people } = await shareState(userId);
  const names = new Map(people.map(p => [p.id, p.you ? "you" : p.name]));
  const where = visible(userId, people);
  const [rows, books] = await Promise.all([
    db.recipe.findMany({ where, orderBy: { createdAt: "desc" } }),
    db.cookbook.findMany({ where, orderBy: { createdAt: "desc" } }),
  ]);
  const saved = rows.flatMap(row => {
    const parsed = recipeSchema.safeParse(row.data);
    return parsed.success ? [{ ...parsed.data, id: row.id, from: names.get(row.userId)!, seenBy: seen(row.seenBy), origin: row.basedOn }] : [];
  });
  const dishes = [...saved.filter(r => r.from === "you"), ...saved.filter(r => r.from !== "you"), ...SAMPLES.map(s => ({ ...s, origin: null }))], ids = dishes.map(d => d.id);
  const [counts, mine, adds, added] = await Promise.all([
    db.recipeStar.groupBy({ by: ["recipeId"], where: { recipeId: { in: ids } }, _count: { recipeId: true } }),
    db.recipeStar.findMany({ where: { userId, recipeId: { in: ids } }, select: { recipeId: true } }),
    db.cookbookAdd.groupBy({ by: ["cookbookId"], where: { cookbookId: { in: BESEDER_BOOKS.map(b => b.id) } }, _count: { cookbookId: true } }),
    db.cookbookAdd.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { cookbookId: true } }),
  ]);
  const stars = new Map(counts.map(c => [c.recipeId, c._count.recipeId])), starred = new Set(mine.map(s => s.recipeId));
  const titles = new Map(dishes.map(({ id, title, from }) => [id, { id, title, from }]));
  // Only what they can see: a recipe that turned private doesn't give away its name.
  const recipes: Recipe[] = dishes.map(({ origin, ...d }) => ({ ...d, ...(origin && titles.has(origin) ? { basedOn: titles.get(origin)! } : {}), stars: stars.get(d.id) ?? 0, starred: starred.has(d.id) }));
  const byId = new Map(recipes.map(r => [r.id, r]));
  const cookbooks: Cookbook[] = books.map(b => {
    const book = { id: b.id, name: b.name, cover: isCover(b.cover) ? b.cover : "gingham" as const, lettering: isLettering(b.lettering) ? b.lettering : "classic" as const, seenBy: seen(b.seenBy), from: names.get(b.userId)!, about: "", kept: false, adds: 0 };
    // Someone else's dish can become private after it was put in, so the rule is checked on the way out too.
    return { ...book, recipeIds: idsIn(b.recipeIds).filter(i => { const dish = byId.get(i); return !!dish && fits(dish, book); }) };
  });
  // The ones they added come first, the newest at the front.
  const kept = added.map(a => a.cookbookId), total = new Map(adds.map(a => [a.cookbookId, a._count.cookbookId])), place = (id: string) => kept.includes(id) ? kept.indexOf(id) : kept.length;
  const beseders: Cookbook[] = BESEDER_BOOKS.map(b => ({ ...b, from: "sample", seenBy: "shared" as const, kept: kept.includes(b.id), adds: total.get(b.id) ?? 0 })).sort((a, b) => place(a.id) - place(b.id));
  return { recipes, cookbooks: [...cookbooks.filter(b => b.from === "you"), ...cookbooks.filter(b => b.from !== "you"), ...beseders], isSharing: people.length > 1 };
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
  if (!BESEDER_BOOKS.some(b => b.id === cookbookId)) throw new ApiRouteError("Cookbook not found", 404);
  await db.cookbookAdd.upsert({ where: { userId_cookbookId: { userId, cookbookId } }, create: { userId, cookbookId }, update: {} });
  return cookbookId;
}
/** Changes one of their own cookbooks, or keeps someone else's, and answers with its id. */
export async function changeBook(userId: string, body: BookAction): Promise<string | undefined> {
  if (body.action === "keep") return keep(userId, body.id, body.on);
  const canSee = new Set(body.action === "add" || body.action === "dishes" ? (await kitchen(userId)).recipes.map(r => r.id) : []);
  return db.$transaction(async tx => {
    await lock(tx, userId);
    if (body.action === "remove") { await tx.cookbook.deleteMany({ where: { id: body.id, userId } }); return undefined; }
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
    if (next.seenBy === "shared") {
      const hidden = { id: { in: next.recipeIds }, userId, seenBy: { not: "shared" } };
      if (body.share) await tx.recipe.updateMany({ where: hidden, data: { seenBy: "shared" } });
      else if (await tx.recipe.count({ where: hidden })) throw new ApiRouteError("A private dish can’t be in a shared cookbook", 409);
    }
    const saved = now ? await tx.cookbook.update({ where: { id: now.id }, data: next }) : await tx.cookbook.create({ data: { userId, ...next } });
    return saved.id;
  });
}
