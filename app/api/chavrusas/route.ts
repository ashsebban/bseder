import { after, NextResponse } from "next/server";
import { z } from "zod";
import { copyPlans } from "@/features/google-calendar/lib/google";
import * as chavrusas from "@/features/chavrusas/server/chavrusas";
import { amountSchema, detailsSchema, whenSchema } from "@/features/chavrusas/lib/learning";
import { isZone } from "@/features/chavrusas/lib/when";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";

const id = z.string().uuid(), sessionId = id, token = z.string().regex(/^[\w-]{20,64}$/), zone = z.string().refine(isZone), minutes = z.number().int().min(5).max(600);
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), zone, details: detailsSchema, /** Whose card in People it was started from. */ person: z.string().min(1).max(64).optional() }),
  z.object({ action: z.literal("edit"), id, details: detailsSchema }),
  z.object({ action: z.literal("log"), id, sessionId, amount: amountSchema, minutes: minutes.optional() }),
  z.object({ action: z.literal("skip"), id, sessionId }),
  z.object({ action: z.literal("undo"), id, sessionId }),
  z.object({ action: z.literal("add"), id, when: whenSchema, minutes, amount: amountSchema }),
  z.object({ action: z.literal("move"), id, sessionId, when: whenSchema }),
  z.object({ action: z.literal("answer"), id, sessionId, yes: z.boolean() }),
  z.object({ action: z.literal("finish"), id }),
  z.object({ action: z.literal("reopen"), id }),
  z.object({ action: z.literal("siyum"), id, when: whenSchema }),
  z.object({ action: z.literal("leave"), id }),
  z.object({ action: z.literal("invite"), id }),
  z.object({ action: z.literal("peek"), token, zone }),
  z.object({ action: z.literal("join"), token, zone }),
]);
export type ChavrusaAction = z.infer<typeof bodySchema>;

export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  if (new URL(request.url).searchParams.has("waiting")) return NextResponse.json({ waiting: await chavrusas.waitingFor(user.id) });
  await chavrusas.topUp(user.id);
  return NextResponse.json({ chavrusas: await chavrusas.list(user.id) });
}, { label: "api/chavrusas GET" });

function run(userId: string, b: ChavrusaAction): Promise<string[]> {
  switch (b.action) {
    case "create": return chavrusas.create(userId, b.zone, b.details, b.person);
    case "edit": return chavrusas.edit(userId, b.id, b.details);
    case "log": return chavrusas.settle(userId, b.id, b.sessionId, { status: "done", amount: b.amount, minutes: b.minutes });
    case "skip": return chavrusas.settle(userId, b.id, b.sessionId, { status: "skipped", amount: null });
    case "undo": return chavrusas.settle(userId, b.id, b.sessionId, { status: "planned", amount: null });
    case "add": return chavrusas.addSession(userId, b.id, b.when, b.minutes, b.amount);
    case "move": return chavrusas.move(userId, b.id, b.sessionId, b.when);
    case "answer": return chavrusas.answer(userId, b.id, b.sessionId, b.yes);
    case "finish": return chavrusas.finish(userId, b.id);
    case "reopen": return chavrusas.reopen(userId, b.id);
    case "siyum": return chavrusas.setSiyum(userId, b.id, b.when);
    case "leave": return chavrusas.leave(userId, b.id);
    case "join": return chavrusas.join(userId, b.zone, b.token);
    default: throw new ApiRouteError("Invalid request", 400);
  }
}

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bodySchema.safeParse(await readJsonBody(request, { maxBodyBytes: 5_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid request", 400);
  const body = parsed.data;
  if (body.action === "peek") return NextResponse.json(await chavrusas.peek(user.id, body.zone, body.token));
  if (body.action === "invite") {
    const created = await chavrusas.invite(user.id, body.id);
    return NextResponse.json({ chavrusas: await chavrusas.list(user.id), token: created });
  }
  const changed = await run(user.id, body);
  after(async () => { for (const id of changed) await copyPlans(id); });
  return NextResponse.json({ chavrusas: await chavrusas.list(user.id) });
}, { label: "api/chavrusas POST", maxBodyBytes: 5_000 });
