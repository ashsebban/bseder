"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { NAV_ICONS, useNavTabs } from "@/components/layout/use-nav-tabs";
import { NAV_PAGES, placeTab, saveTabs, type NavPage } from "@/lib/nav-tabs";
import { SettingsGroup } from "./settings-fields";

const SPOTS = ["First", "Second", "Third", "Fourth", "Fifth"];

/** Looks like the menu it changes. Each spot is a list laid over its icon and name. */
export function MenuTabsEditor({ userId }: { userId: string }) {
  const { tabs, rest, chosen } = useNavTabs(userId);
  const [status, setStatus] = useState("");
  const save = (next: NavPage[] | null) => setStatus(saveTabs(userId, next) ? "Saved on this device" : "This browser won’t let us save that.");
  return (
    <SettingsGroup title="Main menu" description="Tap one to change it. On a phone, you can also press and hold the menu at the bottom.">
      <ol className="flex py-1">
        {tabs.map((tab, i) => {
          const Icon = NAV_ICONS[tab];
          return (
            <li key={SPOTS[i]} className="relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg focus-within:ring-2 focus-within:ring-brand">
              <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
              <span className="flex max-w-full items-center gap-0.5 text-xs font-semibold text-text"><span className="truncate">{NAV_PAGES[tab].label}</span><ChevronDown className="h-3 w-3 shrink-0 text-text-muted" aria-hidden="true" /></span>
              <select aria-label={`${SPOTS[i]} page in the menu`} className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0" value={tab} onChange={e => save(placeTab(tabs, i, e.target.value as NavPage))}>
                {(Object.keys(NAV_PAGES) as NavPage[]).map(page => <option key={page} value={page}>{NAV_PAGES[page].label}</option>)}
              </select>
            </li>
          );
        })}
      </ol>
      <div className="flex min-h-11 items-center justify-between gap-3 text-xs text-text-muted">
        <p role="status">{status || `Under your picture: ${rest.map(page => NAV_PAGES[page].label).join(", ")}`}</p>
        {chosen && <button type="button" className="min-h-11 shrink-0 text-sm font-semibold text-brand" onClick={() => save(null)}>Reset menu</button>}
      </div>
    </SettingsGroup>
  );
}
