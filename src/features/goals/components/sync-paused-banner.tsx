"use client";

import { CloudOff } from "lucide-react";
import { SyncReview } from "./sync-review";
import type { useGoalsSync } from "@/features/goals/hooks/use-goals-sync";

type Sync = ReturnType<typeof useGoalsSync>;

/** Shown on the Goals page and the planner when saving to the server is paused. */
export function SyncPausedBanner({ syncError, review, resolve, retrySync }: Pick<Sync, "syncError" | "review" | "resolve" | "retrySync">) {
  if (!syncError) return null;
  return (
    <section role="status" className="mb-3 rounded-2xl border border-line bg-surface p-3 text-sm">
      <h2 className="flex items-center gap-2 font-semibold"><CloudOff size={17} aria-hidden />Sync paused</h2>
      <p className="mb-2 mt-1 text-text-muted">{syncError}</p>
      <div className="flex flex-wrap items-center gap-2">
        {review && <SyncReview snapshot={review} resolve={resolve} />}
        <button className="min-h-11 rounded-lg border border-line px-3 font-semibold" onClick={retrySync}>Retry sync</button>
      </div>
    </section>
  );
}
