import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { mergePlans } from "@/features/shabbos/lib/merge-plan";
import { firstList, hasFood, isPlanKey, nextTodo, planSchema, SHOPPING } from "@/features/shabbos/lib/plan";
import { readHere, type Here, type PlanPerson } from "@/features/shabbos/lib/people";
import { setHere, whereIs } from "@/features/shabbos/server/presence";
import { listKey, planOwner, readPlan, shareState } from "@/features/shabbos/server/sharing";

const MAX_BODY = 400_000;
/** The others on this plan. `here` is where the one asking is: undefined says nothing about it, null means they left. */
async function others(userId: string, ownerId: string, here?: Here | null) {
  const people: PlanPerson[] = (await shareState(userId)).people.filter(p => !p.you).map(({ id, name, avatar }) => ({ id, name, avatar, here: whereIs(ownerId, id) }));
  if (here !== undefined) setHere(ownerId, userId, people.length ? here : null);
  return { people, sharedWith: people.map(p => p.name) }; // sharedWith: for pages opened before this had pictures
}

/** The plan for the Shabbos or Yom Tov ending on `date` (or the running shopping list), and the last one before it with food in it. */
export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const asked = new URL(request.url).searchParams, endsOn = asked.get("date");
  if (!isPlanKey(endsOn)) throw new ApiRouteError("Invalid date", 400);
  const userId = await planOwner(user.id);
  const [current, earlier, who] = await Promise.all([
    db.shabbosPlan.findUnique({ where: { userId_endsOn: { userId, endsOn } } }),
    db.shabbosPlan.findMany({ where: { userId, endsOn: { lt: endsOn } }, orderBy: { endsOn: "desc" }, take: 6 }),
    others(user.id, userId, asked.has("at") ? readHere(asked.get("at")) : undefined),
  ]);
  const before = earlier.map(e => readPlan(e.data));
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  // Dates sort before the word, so for the shopping list `earlier` is the newest Shabbos plans.
  const start = endsOn === SHOPPING && !current ? firstList(before.filter((_, i) => earlier[i]!.endsOn >= yesterday)) : readPlan(current?.data);
  const todo = start.todo ?? (endsOn === SHOPPING ? undefined : nextTodo(before.find(p => p.todo)?.todo));
  return NextResponse.json({
    plan: { ...start, todo }, revision: current?.revision ?? 0, list: listKey(userId),
    previous: before.find(hasFood) ?? null,
    stores: before.find(p => p.stores)?.stores ?? [],
    ...who,
  });
}, { label: "api/shabbos-plan GET" });

/**
 * Saves a plan. `base` is the last copy this page had from us. With it, a plan someone else changed meanwhile is
 * combined rather than refused, and the answer has the result.
 */
export const PUT = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const body = await readJsonBody<{ date?: unknown; plan?: unknown; base?: unknown; revision?: unknown; list?: unknown } | null>(request, { maxBodyBytes: MAX_BODY });
  const mine = planSchema.safeParse(body?.plan), base = planSchema.safeParse(body?.base);
  const endsOn = body?.date, revision = body?.revision;
  if (!isPlanKey(endsOn) || !mine.success || !Number.isInteger(revision)) throw new ApiRouteError("Invalid plan", 400);
  const userId = await planOwner(user.id);
  // They joined or left a list since this page loaded, so it is about another plan.
  if ((body?.list ?? listKey(user.id)) !== listKey(userId)) throw new ApiRouteError("List changed", 409);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const saved = await db.shabbosPlan.findUnique({ where: { userId_endsOn: { userId, endsOn } } });
    const now = saved?.revision ?? 0;
    if (now !== revision && !base.success) throw new ApiRouteError("Plan changed elsewhere", 409);
    const plan = now === revision ? mine.data : mergePlans(base.data!, mine.data, readPlan(saved?.data));
    if (saved) {
      const { count } = await db.shabbosPlan.updateMany({ where: { userId, endsOn, revision: now }, data: { data: plan, revision: { increment: 1 } } });
      if (!count) continue;
    } else {
      try { await db.shabbosPlan.create({ data: { userId, endsOn, data: plan } }); }
      catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") continue;
        throw error;
      }
    }
    return NextResponse.json({ revision: now + 1, plan, ...await others(user.id, userId) });
  }
  throw new ApiRouteError("Plan changed elsewhere", 409);
}, { label: "api/shabbos-plan PUT", maxBodyBytes: MAX_BODY });
