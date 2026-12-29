import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { EMPTY_PLAN, hasFood, isPlanDate, planSchema } from "@/features/shabbos/lib/plan";

const MAX_BODY = 200_000;
const read = (data: unknown) => { const parsed = planSchema.safeParse(data); return parsed.success ? parsed.data : EMPTY_PLAN; };

/** The plan for the Shabbos or Yom Tov ending on `date`, and the last one before it with food in it. */
export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const endsOn = new URL(request.url).searchParams.get("date");
  if (!isPlanDate(endsOn)) throw new ApiRouteError("Invalid date", 400);
  const [current, earlier] = await Promise.all([
    db.shabbosPlan.findUnique({ where: { userId_endsOn: { userId: user.id, endsOn } } }),
    db.shabbosPlan.findMany({ where: { userId: user.id, endsOn: { lt: endsOn } }, orderBy: { endsOn: "desc" }, take: 6 }),
  ]);
  const before = earlier.map(e => read(e.data));
  return NextResponse.json({
    plan: read(current?.data), revision: current?.revision ?? 0,
    previous: before.find(hasFood) ?? null,
    stores: before.find(p => p.stores)?.stores ?? [],
  });
}, { label: "api/shabbos-plan GET" });

export const PUT = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const body = await readJsonBody<{ date?: unknown; plan?: unknown; revision?: unknown } | null>(request, { maxBodyBytes: MAX_BODY });
  const parsed = planSchema.safeParse(body?.plan);
  const endsOn = body?.date, revision = body?.revision;
  if (!isPlanDate(endsOn) || !parsed.success || !Number.isInteger(revision)) throw new ApiRouteError("Invalid plan", 400);

  if (revision === 0) {
    try {
      await db.shabbosPlan.create({ data: { userId: user.id, endsOn, data: parsed.data } });
      return NextResponse.json({ revision: 1 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ApiRouteError("Plan changed elsewhere", 409);
      throw error;
    }
  }
  const saved = await db.shabbosPlan.updateMany({
    where: { userId: user.id, endsOn, revision: revision as number },
    data: { data: parsed.data, revision: { increment: 1 } },
  });
  if (!saved.count) throw new ApiRouteError("Plan changed elsewhere", 409);
  return NextResponse.json({ revision: (revision as number) + 1 });
}, { label: "api/shabbos-plan PUT", maxBodyBytes: MAX_BODY });
