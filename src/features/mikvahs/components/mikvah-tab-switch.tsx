"use client";

import { Switch } from "@/components/ui/switch";
import { useNavAudience } from "@/components/layout/use-nav-audience";
import { setMikvahTab } from "../lib/mikvah-tab";

export function MikvahTabSwitch({ userId }: { userId: string }) {
  const { mikvahTab } = useNavAudience(userId);
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4">
      <div>
        <p id="mikvah-tab-label" className="text-sm font-semibold text-text">Keep Mikvah in my main menu</p>
        <p className="mt-0.5 text-sm text-text-muted">Only on this device. We don’t save this choice.</p>
      </div>
      <Switch aria-labelledby="mikvah-tab-label" checked={mikvahTab} onCheckedChange={on => setMikvahTab(userId, on)} />
    </div>
  );
}
