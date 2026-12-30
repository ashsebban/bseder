// Route protection middleware.
// Runs on every request before the page renders.
//
// Rules:
//   /auth/*           → public (sign-in, sign-up, forgot-password, reset-password)
//   /onboarding       → requires auth; if onboarding already done → /planner
//   /admin/*          → requires auth + isAdmin
//   /planner, /goals, /settings → requires auth; if onboarding not done → /onboarding
//   /                 → always redirects to /planner
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export default async function middleware(req: NextRequest) {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const token = await getToken({ req, secret: process.env.AUTH_SECRET, secureCookie: process.env.NODE_ENV === "production" });
  const session = token
    ? {
        user: {
          id: token.id as string | undefined,
          isAdmin: Boolean(token.isAdmin),
          onboardingComplete: Boolean(token.onboardingComplete),
        },
      }
    : null;

  // Never intercept NextAuth's own API routes — they must be handled by the route handler
  if (path.startsWith("/api/auth/")) return NextResponse.next();

  // Public auth pages — redirect signed-in users away
  if (path.startsWith("/auth/")) {
    return NextResponse.next();
  }

  // Anyone can read these, signed in or not. Google links to them when someone connects a calendar,
  // and an invite to share a Shabbos plan opens /join, /chavrusas/join for a chavrusa, or /people/join to connect.
  if (path === "/about" || path === "/privacy" || path === "/contact" || path === "/join" || path === "/chavrusas/join" || path === "/people/join") return NextResponse.next();

  // All other non-auth routes require a session
  if (!session) {
    return NextResponse.redirect(
      new URL(`/auth/sign-in?callbackUrl=${encodeURIComponent(path)}`, nextUrl),
    );
  }

  // Database tooling must never be reachable with a shared passcode.
  if (path === "/dbvis" || path.startsWith("/dbvis/")) {
    if (!session.user.isAdmin) return new NextResponse(null, { status: 404 });
    return NextResponse.next();
  }

  // Admin routes — 404 for non-admins (don't reveal the route exists)
  if (path.startsWith("/admin")) {
    if (!session.user.isAdmin) {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.next();
  }

  // Onboarding route — if already complete, go to planner
  if (path === "/onboarding") {
    if (session.user.onboardingComplete) {
      return NextResponse.redirect(new URL("/planner", nextUrl));
    }
    return NextResponse.next();
  }

  // Protected app routes — incomplete onboarding → go finish it
  if (!session.user.onboardingComplete && path !== "/onboarding") {
    return NextResponse.redirect(new URL("/onboarding", nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  // Run on page routes only — skip static files, Next.js internals, and all API routes.
  // Public files (theme art, robots.txt) must load on the sign-in and onboarding
  // pages too, so they are never redirected.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/|.*\\.(?:png|svg|webp|jpe?g|gif|ico|txt)$).*)"],
};
