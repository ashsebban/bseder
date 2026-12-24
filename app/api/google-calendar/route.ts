import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { disconnect, googleConfig, GoogleDisconnected, listCalendars } from "@/features/google-calendar/lib/google";

/** Whether Google Calendar is set up and connected, and which calendars there are. */
export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  if (!googleConfig()) return NextResponse.json({ available: false, calendars: null });
  try {
    return NextResponse.json({ available: true, calendars: await listCalendars(user.id) });
  } catch (error) {
    if (error instanceof GoogleDisconnected) return NextResponse.json({ available: true, calendars: null, ended: true });
    throw error;
  }
}, { label: "api/google-calendar GET" });

const hiddenInput = z.object({ hidden: z.array(z.string().min(1).max(300)).max(100) });
export const PUT = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = hiddenInput.safeParse(await readJsonBody(request, { maxBodyBytes: 40_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid choice", 400);
  await db.googleCalendarLink.updateMany({ where: { userId: user.id }, data: { hiddenCalendars: parsed.data.hidden } });
  return NextResponse.json({ ok: true });
}, { label: "api/google-calendar PUT" });

export const DELETE = withApiHandler(async () => {
  const { user } = await requireAuth();
  await disconnect(user.id);
  return NextResponse.json({ ok: true });
}, { label: "api/google-calendar DELETE" });
