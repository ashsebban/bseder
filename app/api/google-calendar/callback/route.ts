import { cookies } from "next/headers";
import { after, NextResponse } from "next/server";
import { withApiHandler } from "@/lib/api-route";
import { requireAuth } from "@/lib/require-auth";
import { connect, copyPlans, googleConfig, startPlans } from "@/features/google-calendar/lib/google";

/** Google sends them back here after they say yes or no. */
export const GET = withApiHandler(async (request) => {
  const { user } = await requireAuth();
  const config = googleConfig();
  if (!config) return new NextResponse(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const [state, verifier, userId, timeZone] = ((await cookies()).get("beseder-google-calendar")?.value ?? "").split(".");
  const code = params.get("code");
  let result = "failed";
  if (state && verifier && params.get("state") === state && userId === user.id) {
    if (params.get("error")) result = timeZone ? "plans-incomplete" : "cancelled";
    else if (code) {
      try {
        const got = await connect(config, user.id, code, verifier);
        if (!timeZone) result = got === "incomplete" ? "incomplete" : "connected";
        else if (got !== "plans") result = "plans-incomplete";
        else {
          await startPlans(user.id, timeZone);
          after(() => copyPlans(user.id));
          result = "plans";
        }
      } catch (error) {
        console.error("[google-calendar] connect failed", error);
      }
    }
  }
  const response = NextResponse.redirect(`${config.site}/settings?tab=calendar&google=${result}`);
  response.cookies.set("beseder-google-calendar", "", { path: "/api/google-calendar/callback", maxAge: 0 });
  return response;
}, { label: "api/google-calendar/callback GET" });
