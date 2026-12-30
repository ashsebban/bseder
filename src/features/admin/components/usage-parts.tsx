"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/cn";

const number = (n: number) => n.toLocaleString("en-US");
/** "Dec 29", for a day written as 2026-12-29. */
export const dayName = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** A number, what it is, and maybe something to judge it by. */
export function Figures({ items }: { items: [label: string, value: string, note?: string][] }) {
  return (
    <dl className={cn("flex-wrap gap-x-8 gap-y-3 px-4 pb-4", items.length === 4 ? "grid grid-cols-2 sm:flex" : "flex")}>
      {items.map(([label, value, note]) => (
        <div key={label} className="flex flex-col"><dt className="order-2 text-sm text-text">{label}</dt><dd className="order-1 whitespace-nowrap text-2xl font-bold tracking-tight text-text">{value}</dd>{note && <dd className="order-3 text-sm text-text-muted">{note}</dd>}</div>
      ))}
    </dl>
  );
}

/** One bar for each day. Point at one, drag across, or use the arrow keys to read it. */
export function DayBars({ title, days }: { title: string; days: { day: string; value: number }[] }) {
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
