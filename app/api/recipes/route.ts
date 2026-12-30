import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { SAMPLES } from "@/features/cookbook/content/samples";
import { kindsFor } from "@/features/cookbook/lib/kashrus";
import { recipeSchema, type Recipe } from "@/features/cookbook/lib/recipe";
import { shareState } from "@/features/shabbos/server/sharing";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";

const MAX_RECIPES = 300;
const id = z.string().uuid();
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), recipe: recipeSchema }),
  z.object({ action: z.literal("change"), id, recipe: recipeSchema }),
  z.object({ action: z.literal("remove"), id }),
]);

/** Theirs, then the recipes of whoever shares their Shabbos plan, then the samples. */
async function list(userId: string): Promise<Recipe[]> {
  const { people } = await shareState(userId);
  const names = new Map(people.map(p => [p.id, p.you ? "you" : p.name]));
  const rows = await db.recipe.findMany({ where: { userId: { in: [...names.keys()] } }, orderBy: { createdAt: "desc" } });
  const saved = rows.flatMap(row => {
    const parsed = recipeSchema.safeParse(row.data);
    return parsed.success ? [{ ...parsed.data, id: row.id, from: names.get(row.userId)! }] : [];
  });
  return [...saved.filter(r => r.from === "you"), ...saved.filter(r => r.from !== "you"), ...SAMPLES];
}

export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  return NextResponse.json({ recipes: await list(user.id) });
}, { label: "api/recipes GET" });

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bodySchema.safeParse(await readJsonBody(request, { maxBodyBytes: 100_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid recipe", 400);
  const body = parsed.data, userId = user.id;
  // Not in recipeSchema: recipes saved before this rule have to keep loading.
  if (body.action !== "remove" && !kindsFor(body.recipe.course).includes(body.recipe.kind)) throw new ApiRouteError("That dish can’t be " + body.recipe.kind, 400);
  let changed: string | undefined;
  if (body.action === "add") {
    if (await db.recipe.count({ where: { userId } }) >= MAX_RECIPES) throw new ApiRouteError("Your cookbook is full", 409);
    changed = (await db.recipe.create({ data: { userId, data: body.recipe as Prisma.InputJsonValue }, select: { id: true } })).id;
  } else {
    // Only their own, whoever else can see it.
    const where = { id: body.id, userId };
    const { count } = body.action === "remove" ? await db.recipe.deleteMany({ where }) : await db.recipe.updateMany({ where, data: { data: body.recipe as Prisma.InputJsonValue } });
    if (!count) throw new ApiRouteError("Recipe not found", 404);
    changed = body.id;
  }
  return NextResponse.json({ recipes: await list(userId), id: changed });
}, { label: "api/recipes POST", maxBodyBytes: 100_000 });
