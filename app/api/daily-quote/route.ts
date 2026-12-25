import { NextResponse } from "next/server";
import { ApiRouteError, withApiHandler } from "@/lib/api-route";
import { parseIsoDate } from "@/lib/date";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/require-auth";
import { QUOTES } from "@/features/quotes/content/quotes";
import { approvedQuotes, quoteFor } from "@/features/quotes/lib/tags";

/** One day's quote, or null when none has been approved yet. */
export const GET = withApiHandler(async (request) => {
  await requireAuth();
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !parseIsoDate(date)) throw new ApiRouteError("Invalid date", 400);
  const quote = quoteFor(date, approvedQuotes(QUOTES, await db.quoteTag.findMany()));
  return NextResponse.json({ quote }, { headers: { "Cache-Control": "private, max-age=300" } });
}, { label: "api/daily-quote GET" });
