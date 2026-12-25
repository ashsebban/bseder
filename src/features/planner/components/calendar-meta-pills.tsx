"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/cn";
import type { CalendarDayMetadata } from "@/features/calendar/types/calendar";

export interface CalendarMetaPill {
  key: string;
  label: string;
  time: string;
  fast?: CalendarDayMetadata;
}

export type CalendarMetaPillsDensity = "compact" | "comfortable" | "inline";

export function buildCalendarMetaPills(
  meta: CalendarDayMetadata | undefined,
  {
    maxItems = 2,
    candleLabel = "Candles",
  }: {
    maxItems?: number;
    candleLabel?: string;
  } = {},
): CalendarMetaPill[] {
  if (!meta) return [];

  const pills: CalendarMetaPill[] = [];
  if (meta.fastBegins || meta.fastEnds) pills.push({
    key: "fast", label: meta.fastBegins ? "Fast starts" : "Fast ends",
    time: meta.fastBegins ?? meta.fastEnds!, fast: meta,
  });
  if (meta.candleLighting) pills.push({ key: "candles", label: candleLabel, time: meta.candleLighting });
  if (meta.shabbosEnds && pills.length < maxItems) pills.push({ key: "ends", label: "Ends", time: meta.shabbosEnds });
  return pills.slice(0, maxItems);
}

function FastPill({ meta, pillClass, labelClass, timeClass }: {
  meta: CalendarDayMetadata; pillClass: string; labelClass: string; timeClass: string;
}) {
  const [end, setEnd] = useState(meta.fastOvernight === "end");
  const label = end ? (meta.fastOvernight === "start" ? "Ends next day" : "Fast ends")
    : (meta.fastOvernight === "end" ? "Starts prev. eve" : "Fast starts");
  const time = end ? meta.fastEnds : meta.fastBegins;
  return (
    <button type="button" aria-label={label + " " + time + (end ? ". Show start time" : ". Show end time")}
      onClick={event => { event.stopPropagation(); setEnd(value => !value); }}
      className={cn(pillClass, "calendar-observance-pill-fast relative after:absolute after:-inset-y-2 after:inset-x-0")}>
      <span className={labelClass}>{label}</span>
      <span className={cn(timeClass, "whitespace-nowrap")}>{time}</span>
      <ArrowLeftRight aria-hidden="true" className="h-3 w-3 shrink-0" />
    </button>
  );
}

export function CalendarMetaPills({
  pills,
  interactive = true,
  density = "comfortable",
  orientation = "vertical",
  align = "end",
  className,
}: {
  pills: CalendarMetaPill[];
  interactive?: boolean;
  density?: CalendarMetaPillsDensity;
  orientation?: "vertical" | "horizontal";
  align?: "start" | "end";
  className?: string;
}) {
  if (pills.length === 0) return null;

  const containerClassName = cn(
    "flex",
    orientation === "vertical"
      ? cn("flex-col", align === "end" ? "items-end" : "items-start", density === "compact" ? "gap-[3px]" : "gap-1.5")
      : cn("flex-wrap items-center gap-2", align === "end" && "justify-end"),
    className,
  );

  const pillClassName = cn(
    "flex items-center rounded-full border calendar-observance-pill",
    density === "compact" && "gap-1 px-1.5 py-[3px]",
    density === "comfortable" && "gap-1.5 px-2.5 py-1",
    density === "inline" && "gap-1.5 px-2 py-0.5",
  );

  const labelClassName = cn(
    "font-bold",
    density === "compact" ? "text-[11px]" : "uppercase tracking-wide",
    density === "comfortable" && "text-[11px]",
    density === "inline" && "text-[11px]",
  );

  const timeClassName = cn(
    "tabular-nums font-semibold",
    density === "compact" && "whitespace-nowrap text-[11px]",
    density === "comfortable" && "text-[11px]",
    density === "inline" && "text-[11px]",
  );

  return (
    <div className={containerClassName}>
      {pills.map((pill) => interactive && pill.fast?.fastBegins && pill.fast.fastEnds ? (
        <FastPill key={[pill.fast.fastDate, pill.time, pill.fast.fastEnds].join("/")} meta={pill.fast}
          pillClass={pillClassName} labelClass={labelClassName} timeClass={timeClassName} />
      ) : (
        <div key={pill.key} className={cn(pillClassName,pill.key==="fast"&&"calendar-observance-pill-fast")}>
          <span className={labelClassName}>{!interactive && pill.fast ? "Fast" : pill.label}</span>
          <span className={timeClassName}>{pill.fast?.fastOvernight === "end" ? pill.fast.fastEnds : pill.time}</span>
        </div>
      ))}
    </div>
  );
}
