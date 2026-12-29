import { z } from "zod";
import { hasDirectory, nearbyMikvahs } from "@/features/mikvahs/server/directory-source";
import { ApiRouteError, readJsonBody, withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";

const Place = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });

// POST, so that where someone is never becomes part of an address that servers write down.
export const POST = withApiHandler(async request => {
  const { user } = await requireAuth();
  const place = Place.safeParse(await readJsonBody(request, { maxBodyBytes: 500 }));
  if (!place.success) throw new ApiRouteError("Choose a place", 400);
  if (!hasDirectory(user.isAdmin)) throw new ApiRouteError("Not available", 503);
  try { return Response.json({ mikvahs: await nearbyMikvahs(place.data.lat, place.data.lng) }); }
  catch (error) { console.error("[mikvahs]", (error as Error).message); throw new ApiRouteError("Not available", 503); }
}, { label: "mikvahs" });
