import { NextResponse } from "next/server";
import { z } from "zod";
import { cardSchema, familySchema, tagSchema } from "@/features/people/lib/person";
import { isGiven } from "@/features/people/lib/tags";
import * as people from "@/features/people/server/people";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";

// Everything here is only ever the signed-in person's own. What they write about someone is never shown to that person.
const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), card: cardSchema }),
  z.object({ action: z.literal("tag"), tag: tagSchema.refine(t => !isGiven(t)), ids: z.array(cardSchema.shape.id).min(1).max(100), on: z.boolean() }),
  z.object({ action: z.literal("remove"), id: cardSchema.shape.id }),
  z.object({ action: z.literal("family"), family: familySchema, members: z.array(cardSchema.pick({ id: true, name: true })).max(30) }),
]);
export type PeopleAction = z.input<typeof bodySchema>;

const answer = async (userId: string) => NextResponse.json(await people.load(userId), { headers: { "Cache-Control": "private, no-store" } });

export const GET = withApiHandler(async () => answer((await requireAuth()).user.id), { label: "api/people GET" });

export const POST = withApiHandler(async request => {
  const { user } = await requireAuth();
  const parsed = bodySchema.safeParse(await readJsonBody(request, { maxBodyBytes: 90_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid details", 400);
  const body = parsed.data;
  if (body.action === "save") await people.save(user.id, body.card);
  else if (body.action === "tag") await people.setTag(user.id, body.tag, body.ids, body.on);
  else if (body.action === "remove") await people.remove(user.id, body.id);
  else await people.setFamily(user.id, body.family, body.members);
  return answer(user.id);
}, { label: "api/people POST", maxBodyBytes: 90_000 });
