import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";
import { authorizeUrl, googleConfig } from "@/features/google-calendar/lib/google";

/** Sends them to Google to say yes. The cookie proves the answer belongs to this browser and account. */
export const GET = withApiHandler(async () => {
  const { user } = await requireAuth();
  const config = googleConfig();
  if (!config) return new NextResponse(null, { status: 404 });
  const state = randomBytes(24).toString("base64url"), verifier = randomBytes(48).toString("base64url");
  const response = NextResponse.redirect(authorizeUrl(config, state, createHash("sha256").update(verifier).digest("base64url")));
  response.cookies.set("beseder-google-calendar", `${state}.${verifier}.${user.id}`, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/api/google-calendar/callback", maxAge: 600,
  });
  return response;
}, { label: "api/google-calendar/connect GET" });
