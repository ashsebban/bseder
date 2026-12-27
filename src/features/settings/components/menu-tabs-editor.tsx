"use client";

import { useState } from "react";
import { NAV_ICONS, useNavTabs } from "@/components/layout/use-nav-tabs";
import { Select } from "@/components/ui/select";
import { NAV_PAGES, placeTab, saveTabs, type NavPage } from "@/lib/nav-tabs";

const SPOTS = ["First", "Second", "Third", "Fourth"];

export function MenuTabsEditor({ userId }: { userId: string }) {
  const { tabs, rest, chosen } = useNavTabs(userId);
  const [status, setStatus] = useState("");
  const save = (next: NavPage[] | null) => setStatus(saveTabs(userId, next) ? "Saved on this device" : "This browser won’t let us save that.");
  return (
    <section data-setting-label="Main menu" tabIndex={-1} className="mb-4 scroll-mt-24 rounded-2xl border border-line bg-surface p-4">
      <h3 className="font-semibold text-text">Main menu</h3>
      <p className="mt-1 text-xs text-text-muted">Pick your four pages and their order. The rest stay under your profile picture.</p>
      <ol className="mt-2 divide-y divide-line">
        {tabs.map((tab, i) => {
          const Icon = NAV_ICONS[tab];
          return (
            <li key={SPOTS[i]} className="flex items-center gap-3 py-2">
              <Icon className="h-5 w-5 shrink-0 text-info" aria-hidden="true" />
              <span className="flex-1 text-sm font-medium text-text">{SPOTS[i]}</span>
              <Select aria-label={`${SPOTS[i]} page in the menu`} className="min-h-11 w-40 rounded-lg text-base" value={tab} onChange={e => save(placeTab(tabs, i, e.target.value as NavPage))}>
                {(Object.keys(NAV_PAGES) as NavPage[]).map(page => <option key={page} value={page}>{NAV_PAGES[page].label}</option>)}
              </Select>
            </li>
          );
        })}
      </ol>
      <div className="mt-1 flex min-h-11 flex-wrap items-center justify-between gap-x-3 text-xs text-text-muted">
        <p role="status">{status || `Under your picture: ${rest.map(page => NAV_PAGES[page].label).join(", ")}`}</p>
        {chosen && <button type="button" className="min-h-11 text-sm font-semibold text-brand" onClick={() => save(null)}>Reset menu</button>}
      </div>
    </section>
  );
}
