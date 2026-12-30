import { NextResponse } from "next/server";
import { bookAction } from "@/features/cookbook/lib/books";
import { changeBook, kitchen } from "@/features/cookbook/server/kitchen";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";

export const POST = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const parsed = bookAction.safeParse(await readJsonBody(request, { maxBodyBytes: 60_000 }));
  if (!parsed.success) throw new ApiRouteError("Invalid cookbook", 400);
  const id = await changeBook(user.id, parsed.data);
  return NextResponse.json({ ...await kitchen(user.id), id });
}, { label: "api/cookbooks POST", maxBodyBytes: 60_000 });
