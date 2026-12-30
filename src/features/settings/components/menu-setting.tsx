"use client";

import { useState } from "react";
import { MoreSheet } from "@/components/layout/more-sheet";
import { useNavTabs } from "@/components/layout/use-nav-tabs";
import { NAV_PAGES } from "@/lib/nav-tabs";
import { SettingsGroup, SettingsLink } from "./settings-fields";

/** One line that opens the same place as More, so the menu is only ever arranged in one way. */
export function MenuSetting({ userId }: { userId: string }) {
  const { tabs } = useNavTabs(userId), [open, setOpen] = useState(false);
  return (
    <SettingsGroup title="Menu">
      <SettingsLink label="Edit menu" value={tabs.map(page => NAV_PAGES[page].label).join(", ")} onClick={() => setOpen(true)} />
      <MoreSheet userId={userId} open={open} edit onClose={() => setOpen(false)} />
    </SettingsGroup>
  );
}
