"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { SERVICES } from "@/features/usage/lib/names";
import { isSlow, sizeText, summarize, timeText, type Range } from "@/features/usage/lib/summary";
import type { UsageReport } from "@/features/usage/server/report";
import { DayBars, dayName, Figures } from "./usage-parts";

const RAILWAY = "https://railway.com/project/0d5b4373-f250-48f6-bbe2-61f06b7b395e";
const TABLES: Record<string, string> = {
  users: "People", user_preferences: "Settings", goals: "Goals", assignments: "Calendar items", chavrusas: "Chavrusas", chavrusa_sessions: "Chavrusa sessions",
  shabbos_plans: "Shabbos plans", recipes: "Recipes", recipe_stars: "Recipe stars", cookbooks: "Mini cookbooks", admin_events: "Admin log", usage_counts: "These counts", contact_messages: "Messages", quote_tags: "Quote reviews",
  accounts: "Google sign-ins", google_calendar_links: "Google Calendar connections", goal_active_days: "Goal days", goal_milestones: "Goal steps", goal_status_history: "Goal history",
};
const SHOW = 5;
const number = (n: number) => n.toLocaleString("en-US");

export const VIEWS = [{ label: "Activity", value: "activity" }, { label: "Services", value: "services" }, { label: "Storage", value: "storage" }] as const;
export type View = (typeof VIEWS)[number]["value"];

export function AdminUsage({ usage, range, view, onView }: { usage: UsageReport; range: Range; view: View; onView: (view: View) => void }) {
  const now = summarize(usage.rows, usage.today, range), { tables, server, people, off } = usage;
  const total = tables?.reduce((sum, t) => sum + t.bytes, 0) ?? 0;

  return (
    <div className="space-y-4">
      <SegmentedTabs size="sm" className="flex w-full flex-nowrap [&>button]:flex-1" value={view} onValueChange={onView} options={[...VIEWS]} />
      {view !== "storage" && now.startedOn && <p className="px-1 text-sm text-text-muted">{now.startedOn === usage.today ? "Counting started today, so these aren’t for the whole day." : `Counting started ${dayName(now.startedOn)}, so earlier days are empty.`}</p>}

      {view === "activity" && <>
        <Part title="People">
          <Figures items={[["Used Beseder", number(people.active[range])], ["Joined", number(people.joined[range])], ["Everyone", number(people.all)]]} />
          {range > 1 && <DayBars title="People each day" days={now.peoplePerDay} />}
        </Part>
        <Part title="App calls" about="Each time the app asks our server for something. The Mikvahs page isn’t counted.">
          <Figures items={[["Calls", number(now.calls.total)], ["Average wait", timeText(now.calls.ms)], ["Data sent", sizeText(now.calls.sent)], ["Failed", number(now.calls.failed)]]} />
          {range > 1 && <DayBars title="Calls each day" days={now.calls.perDay} />}
          <Rows key={range} empty="No calls yet." rows={now.calls.list.map(c => ({ id: c.name, name: c.name, value: number(c.calls), size: c.calls, slow: isSlow(c.ms), detail: `${timeText(c.ms)} · ${sizeText(c.bytes)} each`, failed: c.failed }))} />
        </Part>
        <p className="px-1 text-sm text-text-muted">Days begin at midnight in New York.</p>
      </>}

      {view === "services" && <Part title="Outside services" about="Requests our server sent, not counting answers it had saved. Maps load straight to each phone, so MapTiler’s own page counts those.">
        <Rows empty="No requests yet." all rows={now.services.filter(s => s.calls || !off.includes(s.name)).map(s => ({
          id: s.name, name: s.name, value: number(s.calls), failed: s.failed, slow: isSlow(s.ms), detail: s.calls ? `${s.use} · ${timeText(s.ms)}` : s.use,
          more: s.limit && <Limit name={s.name} {...s.limit} />,
        }))} />
        {off.length > 0 && <div className="border-t border-line bg-surfaceMuted px-4 py-3">
          <h3 className="text-sm font-bold text-text">Not set up</h3>
          <ul className="mt-1 space-y-1 text-sm text-text-muted">{SERVICES.filter(s => off.includes(s.name)).map(s => <li key={s.name}><span className="font-semibold text-text">{s.name}:</span> {s.without}</li>)}</ul>
        </div>}
      </Part>}

      {view === "storage" && <>
        <Part title="Database">
          {tables ? <>
            <Figures items={[["Size", sizeText(total)], ["Rows", number(tables.reduce((sum, t) => sum + t.rows, 0))],
              ...(now.sizeBefore ? [[`Since ${dayName(now.sizeBefore.day)}`, change(total - now.sizeBefore.bytes)] as [string, string]] : [])]} />
            <Rows empty="Nothing saved yet." rows={tables.map(t => ({ id: t.table, name: TABLES[t.table] ?? t.table, value: sizeText(t.bytes), size: t.bytes, detail: `${number(t.rows)} ${t.rows === 1 ? "row" : "rows"}` }))} />
          </> : <p className="px-4 pb-4 text-sm text-text-muted">The database didn’t say how big it is.</p>}
        </Part>
        <Part title="Server">
          <Figures items={[["Memory in use", sizeText(server.memory)], ["Last started", new Date(server.since).toLocaleDateString("en-US", { month: "short", day: "numeric" })]]} />
          <p className="px-4 pb-4 text-sm text-text-muted">Processor, disk and the bill are on <a href={RAILWAY} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">Railway</a>. Its disk number is bigger, because it includes MySQL’s own files.</p>
        </Part>
      </>}
    </div>
  );
}
const change = (bytes: number) => Math.abs(bytes) < 1000 ? "No change" : `${bytes > 0 ? "+" : "−"}${sizeText(Math.abs(bytes))}`;

function Part({ title, about, children }: { title: string; about?: string; children: ReactNode }) {
  return (
    <Card aria-label={title} className="overflow-hidden">
      <div className="p-4 pb-3"><h2 className="text-base font-bold text-text">{title}</h2>{about && <p className="mt-0.5 text-sm text-text-muted">{about}</p>}</div>
      {children}
    </Card>
  );
}

interface Row { id: string; name: string; value: string; detail: string; failed?: number; slow?: boolean; more?: ReactNode; /** Draws a line as long as its share of the biggest. */ size?: number }
function Rows({ rows, empty, all }: { rows: Row[]; empty: string; all?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <p className="px-4 pb-4 text-sm text-text-muted">{empty}</p>;
  const shown = all || open ? rows : rows.slice(0, SHOW), biggest = Math.max(1, ...rows.map(r => r.size ?? 0));
  return (
    <div className="border-t border-line">
      <ul className="divide-y divide-line/60 px-4">
        {shown.map(row => (
          <li key={row.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words text-sm font-semibold text-text">{row.name}</span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-text">{row.value}</span>
            </div>
            {row.size !== undefined && <div aria-hidden="true" className="my-1.5 h-1 rounded-full bg-progress" style={{ width: `max(4px, ${row.size / biggest * 100}%)` }} />}
            <p className="text-sm text-text-muted">{row.detail}{row.slow && <span className="font-semibold text-warning"> · slow</span>}{!!row.failed && <span className="font-semibold text-destructive"> · {number(row.failed)} failed</span>}</p>
            {row.more}
          </li>
        ))}
      </ul>
      {shown.length < rows.length && <div className="px-4 pb-4"><Button size="sm" variant="secondary" onClick={() => setOpen(true)}>Show all {rows.length}</Button></div>}
    </div>
  );
}

function Limit({ name, used, calls, per, note }: { name: string; used: number; calls: number; per: "day" | "month"; note?: string }) {
  const share = Math.min(1, used / calls), words = `${number(used)} of ${number(calls)} free ${per === "day" ? "today" : "this month"}`;
  return (
    <div className="mt-2">
      <div role="meter" aria-label={`${name} limit`} aria-valuemin={0} aria-valuemax={calls} aria-valuenow={Math.min(used, calls)} aria-valuetext={words} className="h-2 overflow-hidden rounded-full bg-track">
        <div className={cn("h-full rounded-full", share >= 1 ? "bg-destructive" : share >= 0.8 ? "bg-warning" : "bg-progress")} style={{ width: used ? `max(4px, ${share * 100}%)` : 0 }} />
      </div>
      <p className="mt-1 text-sm text-text-muted">{words}{note && ` (${note})`}</p>
    </div>
  );
}
