"use client";

import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/** Shown only while the account can't be reached. It goes away by itself. */
export function SyncPausedBanner({ syncError, retrySync }: { syncError: string | null; retrySync: () => void }) {
  if (!syncError) return null;
  return (
    <Card role="status" className="flex items-center gap-3 p-3 text-sm">
      <CloudOff className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-text"><span className="block font-semibold">Not synced yet</span><span className="text-text-muted">{syncError}</span></p>
      <Button size="sm" variant="secondary" onClick={retrySync}>Try now</Button>
    </Card>
  );
}
