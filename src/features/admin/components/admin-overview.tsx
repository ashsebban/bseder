"use client";

import { ChevronRight, CircleCheck, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { summarize, warnings, yesterday, type Warning } from "@/features/usage/lib/summary";
import type { UsageReport } from "@/features/usage/server/report";
import { DayBars, Figures } from "./usage-parts";

type Where = "activity" | Warning["where"];
const number = (n: number) => n.toLocaleString("en-US");
const link = "flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand";

/** The answer to "is everything all right?", before anything is opened. */
export function AdminOverview({ usage, onOpen }: { usage: UsageReport; onOpen: (where: Where) => void }) {
  const today = summarize(usage.rows, usage.today, 1), week = summarize(usage.rows, usage.today, 7), before = yesterday(usage.rows, usage.today);
  const than = (n?: number) => n === undefined ? undefined : `${number(n)} yesterday`;
  return (
    <div className="space-y-4">
      <Status found={warnings(usage.rows, usage.today)} onOpen={onOpen} />
      <Card aria-label="Today" className="overflow-hidden">
        <h2 className="px-4 pb-3 pt-4 text-base font-bold text-text">Today so far</h2>
        <Figures items={[["People", number(usage.people.active[1]), than(before?.people)], ["App calls", number(today.calls.total), than(before?.calls)], ["Failed", number(today.calls.failed), than(before?.failed)]]} />
        <div className="lg:grid lg:grid-cols-2">
          <DayBars title="People, last 7 days" days={week.peoplePerDay} />
          <div className="hidden lg:block"><DayBars title="App calls, last 7 days" days={week.calls.perDay} /></div>
        </div>
        <button type="button" onClick={() => onOpen("activity")} className={`${link} border-t border-line text-brand`}>See all usage<ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button>
      </Card>
    </div>
  );
}

function Status({ found, onOpen }: { found: Warning[]; onOpen: (where: Where) => void }) {
  if (!found.length) return <p className="flex items-center gap-3 rounded-2xl bg-success-soft p-4 text-base font-bold text-success"><CircleCheck className="h-5 w-5 shrink-0" aria-hidden="true" />Everything looks fine today</p>;
  return (
    <section aria-label="Needs a look" className="overflow-hidden rounded-2xl bg-warning-soft text-warning">
      <h2 className="flex items-center gap-2 px-4 pb-1 pt-4 text-base font-bold"><TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />Needs a look</h2>
      <ul className="divide-y divide-warning/20 pb-1">
        {found.map(({ text, where }) => <li key={text}><button type="button" onClick={() => onOpen(where)} className={`${link} font-medium`}><span className="min-w-0 py-2">{text}</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></button></li>)}
      </ul>
    </section>
  );
}
