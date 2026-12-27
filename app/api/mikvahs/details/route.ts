import { z } from "zod";
import { hasDirectory, mikvahDetails } from "@/features/mikvahs/server/directory-source";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";

const Which = z.object({ id: z.string().regex(/^\d{1,9}$/) });

// POST for the same reason as the search: which mikvah someone opens is not written down.
export const POST = withApiHandler(async request => {
  const { user } = await requireAuth();
  const which = Which.safeParse(await readJsonBody(request, { maxBodyBytes: 200 }));
  if (!which.success) throw new ApiRouteError("Choose a mikvah", 400);
  if (!hasDirectory(user.isAdmin)) throw new ApiRouteError("Not available", 503);
  try { return Response.json({ details: await mikvahDetails(which.data.id) }); }
  catch (error) { console.error("[mikvahs]", (error as Error).message); throw new ApiRouteError("Not available", 503); }
}, { label: "mikvah details" });
