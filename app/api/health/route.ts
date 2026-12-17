import { NextResponse } from "next/server";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    await db.authRateBucket.count({ take: 1 });
    await db.goal.findFirst({select: {id: true, clientId: true}});
    if (!process.env.AUTH_SECRET || (process.env.BETA_INVITE_ONLY === "true" && !process.env.BETA_INVITE_CODE)) throw new Error("Configuration incomplete");
    return NextResponse.json({status: "ok"}, {headers: {"Cache-Control": "no-store"}});
  } catch {
    return NextResponse.json({status: "unavailable"}, {status: 503, headers: {"Cache-Control": "no-store"}});
  }
}
