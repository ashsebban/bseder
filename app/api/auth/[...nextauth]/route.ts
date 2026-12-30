// NextAuth v5 catch-all route handler.
// Handles GET and POST for all auth endpoints:
//   /api/auth/signin, /api/auth/callback/google, /api/auth/session, etc.
import { counted } from "@/features/usage/server/counter";
import { handlers } from "@/lib/auth";

export const GET = counted("api/auth GET", handlers.GET);
export const POST = counted("api/auth POST", handlers.POST);
