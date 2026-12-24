import { NextResponse } from "next/server";
import { ApiRouteError, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";
import { GoogleDisconnected, listEvents } from "@/features/google-calendar/lib/google";

const MAX_DAYS = 45;

export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const params = new URL(request.url).searchParams;
  const from = new Date(params.get("from") ?? ""), to = new Date(params.get("to") ?? "");
  const days = (to.getTime() - from.getTime()) / 86400_000;
  if (!(days > 0 && days <= MAX_DAYS)) throw new ApiRouteError("Invalid dates", 400);
  try {
    const found = await listEvents(user.id, from.toISOString(), to.toISOString());
    return NextResponse.json({ connected: !!found, events: found?.events ?? [], partial: found?.partial ?? false }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof GoogleDisconnected) return NextResponse.json({ connected: false, events: [], partial: false });
    throw error;
  }
}, { label: "api/google-calendar/events GET" });
