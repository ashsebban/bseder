import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { seenBySchema } from "@/features/cookbook/lib/books";
import { kindsFor } from "@/features/cookbook/lib/kashrus";
import { MAX_RECIPES, recipeSchema } from "@/features/cookbook/lib/recipe";
import { canSee, changeRecipe, kitchen, removeRecipe, star } from "@/features/cookbook/server/kitchen";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";

const id = z.string().uuid(), seenBy = seenBySchema.optional();
const bodySchema = z.discriminatedUnion("action", [
  // basedOn: the recipe it started from, which stays as it is.
  z.object({ action: z.literal("add"), recipe: recipeSchema, seenBy, basedOn: z.string().min(1).max(64).optional() }),
  z.object({ action: z.literal("change"), id, recipe: recipeSchema, seenBy }),
  z.object({ action: z.literal("remove"), id }),
  // The samples can be starred too, and their ids aren't uuids.
  z.object({ action: z.literal("star"), id: z.string().min(1).max(64), on: z.boolean() }),
]);

export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth(), book = z.string().uuid().safeParse(new URL(request.url).searchParams.get("book"));
  return NextResponse.json(await kitchen(user, book.data));
}, { label: "api/recipes GET" });

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bodySchema.safeParse(await readJsonBody(request, { maxBodyBytes: 100_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid recipe", 400);
  const body = parsed.data, userId = user.id;
  // Not in recipeSchema: recipes saved before this rule have to keep loading.
  if ("recipe" in body && !kindsFor(body.recipe.course).includes(body.recipe.kind)) throw new ApiRouteError("That dish can’t be " + body.recipe.kind, 400);
  let changed: string;
  if (body.action === "add") {
    if (await db.recipe.count({ where: { userId } }) >= MAX_RECIPES) throw new ApiRouteError("Your cookbook is full", 409);
    const basedOn = body.basedOn && await canSee(userId, body.basedOn) ? body.basedOn : null;
    changed = (await db.recipe.create({ data: { userId, basedOn, data: body.recipe as Prisma.InputJsonValue, ...(body.seenBy ? { seenBy: body.seenBy } : {}) }, select: { id: true } })).id;
  } else {
    changed = body.id;
    // Only that it worked: sending every recipe back for each star is slow, and an older answer would undo a newer star.
    if (body.action === "star") { await star(userId, body.id, body.on); return NextResponse.json({ id: changed }); }
    if (body.action === "remove") await removeRecipe(userId, body.id);
    else await changeRecipe(userId, body.id, body.recipe as Prisma.InputJsonValue, body.seenBy);
  }
  return NextResponse.json({ ...await kitchen(user), id: changed });
}, { label: "api/recipes POST", maxBodyBytes: 100_000 });
