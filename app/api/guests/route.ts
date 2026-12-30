import { NextResponse } from "next/server";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { guestProfile, type Guest } from "@/features/shabbos/lib/guest";
import { planOwner, readPlan } from "@/features/shabbos/server/sharing";

// Only invitation names come from the shared plan. Profiles always belong to the signed-in user.
export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  const [profiles, history] = await Promise.all([
    db.guestProfile.findMany({ where: { userId: user.id } }),
    db.shabbosPlan.findMany({
      where: { userId: await planOwner(user.id), endsOn: { lt: new Date().toISOString().slice(0, 10) } },
      orderBy: { endsOn: "desc" }, take: 52, select: { data: true, endsOn: true },
    }),
  ]);
  const book = new Map<string, Guest>();
  for (const plan of history) for (const meal of readPlan(plan.data).meals) {
    for (const guest of meal.guests) {
      if (!book.has(guest.id)) book.set(guest.id, { ...guest, invited: plan.endsOn });
    }
  }
  for (const row of profiles) {
    const profile = guestProfile.parse(row.data);
    book.set(row.guestId, { ...book.get(row.guestId), ...profile });
  }
  return NextResponse.json([...book.values()], { headers: { "Cache-Control": "private, no-store" } });
}, { label: "api/guests GET" });

export const PUT = withApiHandler(async request => {
  const { user } = await requireAuth();
  const parsed = guestProfile.safeParse(await readJsonBody(request, { maxBodyBytes: 90000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid guest details", 400);
  const data = parsed.data;
  const key = { userId: user.id, guestId: data.id };
  await db.guestProfile.upsert({ where: { userId_guestId: key }, create: { ...key, data }, update: { data } });
  return NextResponse.json(data);
}, { label: "api/guests PUT" });

export const DELETE = withApiHandler(async request => {
  const { user } = await requireAuth();
  const guestId = new URL(request.url).searchParams.get("id");
  if (!guestId) throw new ApiRouteError("Missing guest", 400);
  await db.guestProfile.deleteMany({ where: { userId: user.id, guestId } });
  return NextResponse.json({ ok: true });
}, { label: "api/guests DELETE" });
