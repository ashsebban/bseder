"use client";

import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/tabs";
import { cn } from "@/lib/cn";
import { sizeText, summarize, timeText, warnings, type Range } from "@/features/usage/lib/summary";
import type { UsageReport } from "@/features/usage/server/report";

const RANGES = [{ label: "Today", value: "1" }, { label: "7 days", value: "7" }, { label: "30 days", value: "30" }];
const RAILWAY = "https://railway.com/project/0d5b4373-f250-48f6-bbe2-61f06b7b395e";
const TABLES: Record<string, string> = {
  users: "People", user_preferences: "Settings", goals: "Goals", assignments: "Calendar items", chavrusas: "Chavrusas", chavrusa_sessions: "Chavrusa sessions",
  shabbos_plans: "Shabbos plans", recipes: "Recipes", admin_events: "Admin log", usage_counts: "These counts", contact_messages: "Messages", quote_tags: "Quote reviews",
  accounts: "Google sign-ins", google_calendar_links: "Google Calendar connections", goal_active_days: "Goal days", goal_milestones: "Goal steps", goal_status_history: "Goal history",
};
const SHOW = 8;
const number = (n: number) => n.toLocaleString("en-US");
const dayName = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function AdminUsage({ usage }: { usage: UsageReport }) {
  const [chosen, setChosen] = useState("7");
  const range = Number(chosen) as Range;
  const now = summarize(usage.rows, usage.today, range), look = warnings(usage.rows, usage.today);
  const { tables, server, people } = usage;
  const total = tables?.reduce((sum, t) => sum + t.bytes, 0) ?? 0;

  return (
    <div className="max-w-3xl space-y-6">
      {look.length
        ? <div className="rounded-2xl bg-warning-soft p-4 text-warning">
            <p className="flex items-center gap-2 text-sm font-bold"><TriangleAlert className="h-4 w-4 shrink-0" />Needs a look</p>
            <ul className="mt-1 space-y-1 text-sm">{look.map(line => <li key={line}>{line}</li>)}</ul>
          </div>
        : <p className="flex items-center gap-2 text-sm text-text-muted"><Check className="h-4 w-4 shrink-0 text-success" />Nothing needs a look today.</p>}

      <SegmentedTabs size="sm" value={chosen} onValueChange={setChosen} options={RANGES} />
      {now.startedOn && range > 1 && <p className="text-sm text-text-muted">Counting started {dayName(now.startedOn)}, so earlier days are empty.</p>}

      <Part title="People">
        <Figures items={[["Used Beseder", number(people.active[range])], ["Joined", number(people.joined[range])], ["Everyone", number(people.all)]]} />
        {range > 1 && <DayBars title="People each day" days={now.peoplePerDay} />}
      </Part>

      <Part title="App calls" about="Each time the app asks our server for something. The Mikvahs page isn’t counted.">
        <Figures items={[["Calls", number(now.calls.total)], ["Average wait", timeText(now.calls.ms)], ["Data sent", sizeText(now.calls.sent)], ["Failed", number(now.calls.failed)]]} />
        {range > 1 && <DayBars title="Calls each day" days={now.calls.perDay} />}
        <Rows key={chosen} empty="No calls yet." rows={now.calls.list.map(c => ({ id: c.name, name: c.name, value: number(c.calls), detail: `${timeText(c.ms)} · ${sizeText(c.bytes)} each`, failed: c.failed }))} />
      </Part>

      <Part title="Outside services" about="Requests our server sent. Maps load straight from MapTiler to each phone, so check its own page for those.">
        <Rows empty="No requests yet." all rows={now.services.map(s => ({
          id: s.name, name: s.name, value: number(s.calls), failed: s.failed, detail: s.calls ? `${s.use} · ${timeText(s.ms)}` : s.use,
          more: s.limit && <Limit name={s.name} {...s.limit} />,
        }))} />
      </Part>

      <Part title="Database">
        {tables ? <>
          <Figures items={[["Size", sizeText(total)], ["Rows", number(tables.reduce((sum, t) => sum + t.rows, 0))],
            ...(now.sizeBefore ? [[`Since ${dayName(now.sizeBefore.day)}`, change(total - now.sizeBefore.bytes)] as [string, string]] : [])]} />
          <Rows empty="Nothing saved yet." rows={tables.map(t => ({ id: t.table, name: TABLES[t.table] ?? t.table, value: sizeText(t.bytes), detail: `${number(t.rows)} ${t.rows === 1 ? "row" : "rows"}` }))} />
        </> : <p className="px-4 pb-4 text-sm text-text-muted">The database didn’t say how big it is.</p>}
      </Part>

      <Part title="Server">
        <Figures items={[["Memory in use", sizeText(server.memory)], ["Last started", new Date(server.since).toLocaleDateString("en-US", { month: "short", day: "numeric" })]]} />
        <p className="px-4 pb-4 text-sm text-text-muted">It starts again each time a change goes live. Processor, disk and the bill are on <a href={RAILWAY} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">Railway</a>. Its disk number is bigger, because it includes MySQL’s own files. Days on this page begin at midnight in New York.</p>
      </Part>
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

function Figures({ items }: { items: [string, string][] }) {
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-3 px-4 pb-4">
      {items.map(([label, value]) => <div key={label} className="flex flex-col-reverse justify-end"><dt className="text-sm text-text-muted">{label}</dt><dd className="whitespace-nowrap text-xl font-bold text-text">{value}</dd></div>)}
    </dl>
  );
}

interface Row { id: string; name: string; value: string; detail: string; failed?: number; more?: ReactNode }
function Rows({ rows, empty, all }: { rows: Row[]; empty: string; all?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <p className="px-4 pb-4 text-sm text-text-muted">{empty}</p>;
  const shown = all || open ? rows : rows.slice(0, SHOW);
  return (
    <div className="border-t border-line">
      <ul className="divide-y divide-line/60 px-4">
        {shown.map(row => (
          <li key={row.id} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words text-sm font-semibold text-text">{row.name}</span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-text">{row.value}</span>
            </div>
            <p className="text-sm text-text-muted">{row.detail}{!!row.failed && <span className="font-semibold text-destructive"> · {number(row.failed)} failed</span>}</p>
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

/** One bar for each day. Point at one, drag across, or use the arrow keys to read it. */
function DayBars({ title, days }: { title: string; days: { day: string; value: number }[] }) {
  const [picked, setPicked] = useState<number | null>(null);
  const top = Math.max(1, ...days.map(d => d.value)), at = days[picked ?? days.length - 1]!;
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setPicked(Math.min(days.length - 1, Math.max(0, Math.floor((e.clientX - box.left) / box.width * days.length))));
  };
  const step = (e: KeyboardEvent) => {
    const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!by) return;
    e.preventDefault();
    setPicked(was => Math.min(days.length - 1, Math.max(0, (was ?? days.length - 1) + by)));
  };
  return (
    <div className="px-4 pb-4">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <h3 className="font-semibold text-text">{title}</h3>
        <p className="text-text-muted">{dayName(at.day)}: <span className="font-semibold text-text">{number(at.value)}</span></p>
      </div>
      <div role="slider" tabIndex={0} aria-label={title} aria-valuemin={0} aria-valuemax={days.length - 1} aria-valuenow={picked ?? days.length - 1} aria-valuetext={`${dayName(at.day)}: ${number(at.value)}`}
        onPointerMove={point} onPointerDown={point} onPointerLeave={() => setPicked(null)} onKeyDown={step} onBlur={() => setPicked(null)}
        className="flex h-24 cursor-default touch-pan-y items-end border-b border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
        {days.map((d, i) => (
          <div key={d.day} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
            <div className={cn("w-full max-w-6 rounded-t bg-progress transition-opacity", picked !== null && picked !== i && "opacity-40")} style={{ height: d.value ? `max(3px, ${d.value / top * 100}%)` : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-text-muted"><span>{dayName(days[0]!.day)}</span><span>Today</span></div>
    </div>
  );
}
