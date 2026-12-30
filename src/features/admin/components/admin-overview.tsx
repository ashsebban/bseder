"use client";

import { ChevronRight, CircleCheck, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { summarize, warnings } from "@/features/usage/lib/summary";
import type { UsageReport } from "@/features/usage/server/report";
import { DayBars, Figures } from "./usage-parts";

/** The answer to "is everything all right?", before anything is opened. */
export function AdminOverview({ usage, onOpen }: { usage: UsageReport; onOpen: () => void }) {
  const look = warnings(usage.rows, usage.today), today = summarize(usage.rows, usage.today, 1), week = summarize(usage.rows, usage.today, 7);
  return (
    <div className="space-y-4">
      <Status lines={look} />
      <Card aria-label="Today" className="overflow-hidden">
        <h2 className="px-4 pb-3 pt-4 text-base font-bold text-text">Today</h2>
        <Figures items={[["People", usage.people.active[1].toLocaleString("en-US")], ["App calls", today.calls.total.toLocaleString("en-US")], ["Failed", today.calls.failed.toLocaleString("en-US")]]} />
        <DayBars title="App calls, last 7 days" days={week.calls.perDay} />
        <button type="button" onClick={onOpen} className="flex min-h-12 w-full items-center justify-between border-t border-line px-4 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">See all usage<ChevronRight className="h-4 w-4" aria-hidden="true" /></button>
      </Card>
    </div>
  );
}

export function Status({ lines }: { lines: string[] }) {
  return lines.length ? (
    <section aria-label="Needs a look" className="flex gap-3 rounded-2xl bg-warning-soft p-4 text-warning">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div><h2 className="text-base font-bold">Needs a look</h2><ul className="mt-1 space-y-1 text-sm">{lines.map(line => <li key={line}>{line}</li>)}</ul></div>
    </section>
  ) : (
    <p className="flex items-center gap-3 rounded-2xl bg-success-soft p-4 text-base font-bold text-success"><CircleCheck className="h-5 w-5 shrink-0" aria-hidden="true" />Everything looks fine today</p>
  );
}
