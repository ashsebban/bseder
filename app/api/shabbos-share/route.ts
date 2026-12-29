import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";
import { cancelInvite, createInvite, endShare, join, peekInvite, shareState } from "@/features/shabbos/server/sharing";

const token = z.string().regex(/^[\w-]{20,64}$/);
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("invite") }),
  z.object({ action: z.literal("cancel-invite") }),
  z.object({ action: z.literal("peek"), token }),
  z.object({ action: z.literal("join"), token }),
  z.object({ action: z.literal("end"), memberId: z.string().min(1).max(36) }),
]);

export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  return NextResponse.json(await shareState(user.id));
}, { label: "api/shabbos-share GET" });

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bodySchema.safeParse(await readJsonBody(request, { maxBodyBytes: 2_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid request", 400);
  const body = parsed.data;
  if (body.action === "peek") return NextResponse.json(await peekInvite(user.id, body.token));
  if (body.action === "invite") {
    const created = await createInvite(user.id);
    return NextResponse.json({ ...(await shareState(user.id)), token: created });
  }
  if (body.action === "cancel-invite") await cancelInvite(user.id);
  if (body.action === "join") await join(user.id, body.token);
  if (body.action === "end") await endShare(user.id, body.memberId);
  return NextResponse.json(await shareState(user.id));
}, { label: "api/shabbos-share POST", maxBodyBytes: 2_000 });
