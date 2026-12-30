import type { CodeReview } from "@prisma/client";
import { db } from "@/lib/db";
import type { ReadReview, SavedReview } from "../lib/review";

export function toSaved({ details, promptVersion, createdAt, ...row }: CodeReview): SavedReview {
  return { ...row, ...(details as unknown as Pick<ReadReview, "limits" | "filesRead" | "scores" | "problems">), version: promptVersion, createdAt: createdAt.toISOString() };
}
/** Newest first. */
export const getReviews = async () => (await db.codeReview.findMany({ orderBy: { createdAt: "desc" }, take: 100 })).map(toSaved);
/** The version that is live, so a review can say which code it read. Railway sets it. */
export const liveCommit = () => /^[0-9a-f]{40}$/.test(process.env.RAILWAY_GIT_COMMIT_SHA ?? "") ? process.env.RAILWAY_GIT_COMMIT_SHA! : null;
