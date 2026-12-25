import { after, NextResponse } from "next/server";
import { z } from "zod";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";
import { copyPlans, startPlans, stopPlans } from "@/features/google-calendar/lib/google";
import { isTimeZone } from "@/features/google-calendar/lib/plans";

const input = z.object({ on: z.boolean(), timeZone: z.string().refine(isTimeZone) });

/** Turns copying plans to Google on or off. */
export const PUT = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = input.safeParse(await readJsonBody(request, { maxBodyBytes: 1000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid choice", 400);
  const { on, timeZone } = parsed.data;
  if (!on) await stopPlans(user.id);
  else if (await startPlans(user.id, timeZone)) after(() => copyPlans(user.id));
  else throw new ApiRouteError("Google hasn’t given permission", 409);
  return NextResponse.json({ ok: true });
}, { label: "api/google-calendar/plans PUT" });
