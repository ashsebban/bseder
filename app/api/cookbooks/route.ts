import { NextResponse } from "next/server";
import { bookAction } from "@/features/cookbook/lib/books";
import { changeBook, kitchen, report } from "@/features/cookbook/server/kitchen";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import { clientIp } from "@/lib/auth-rate-policy";
import { requireAuth } from "@/lib/require-auth";

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bookAction.safeParse(await readJsonBody(request, { maxBodyBytes: 60_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid cookbook", 400);
  if (parsed.data.action === "report") {
    if (!await consumeAuthAttempt("contact", user.email, clientIp(request.headers))) throw new ApiRouteError("That’s a lot of messages. Please try again in an hour.", 429);
    await report(user, parsed.data.id, parsed.data.why);
    return NextResponse.json({ id: parsed.data.id });
  }
  const id = await changeBook(user, parsed.data);
  return NextResponse.json({ ...await kitchen(user, id), id });
}, { label: "api/cookbooks POST", maxBodyBytes: 60_000 });
