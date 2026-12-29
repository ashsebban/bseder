"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChevronDown, Flame, ListChecks, Moon, Utensils, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { ToolButton, ToolRow } from "@/components/ui/tool-row";
import { PlaceButton } from "@/features/shuls/components/place-button";
import { addDays, dayText, getRelativeDayLabel, startOfDay, toIsoDate } from "@/lib/date";
import { resolveLocation } from "@/features/calendar/lib/locations";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { parshaForCalendar } from "../content/parshiyos";
import { deviceChecklist } from "../lib/checklist";
import { mealsFor, type Meal } from "../lib/plan";
import { useShabbosPlan } from "../lib/use-shabbos-plan";
import { getNextShabbos, getUpcomingDays, havdalahTimes } from "../lib/shabbos-times";
import { ShabbosPlanner } from "./shabbos-planner";
import { SharePlan } from "./share-plan";
import { ShulMincha } from "./shul-mincha";

// The table of Torah readings is only loaded when someone opens this part.
const ParshaWeek = dynamic(() => import("./parsha-week"), { loading: () => <p role="status" className="py-6 text-sm text-text-muted">Loading the parsha…</p> });

function countdown(date: Date, today: Date): string {
  const days = Math.round((startOfDay(date).getTime() - today.getTime()) / 86400000);
  return days < 2 ? getRelativeDayLabel(date, today) : `In ${days} days`;
}

export function ShabbosView({ preferences, storageScope }: { preferences: CalendarPreferences; storageScope: string }) {
  // Set after the page loads, so the server's clock never decides what is shown.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const block = useMemo(() => now && getNextShabbos(now, preferences), [now, preferences]);
  const upcoming = useMemo(() => now ? getUpcomingDays(now, preferences) : [], [now, preferences]);
  const location = resolveLocation(preferences);
  const endings = useMemo(() => block ? havdalahTimes(block.ends.date, preferences) : [], [block, preferences]);
  const parsha = parshaForCalendar(block?.parsha);
  // The calendar library writes "Shemot". Use our own spelling, so the page says it one way.
  const title = block && parsha ? block.title.replace(block.parsha, parsha.name) : block?.title;
  if (!now) return <p role="status" className="py-8 text-sm text-text-muted">Loading times…</p>;
  const today = startOfDay(now);
  // Without a place there are no times, but there is still a Shabbos to plan.
  const lastDay = block?.ends.date ?? addDays(today, 6 - today.getDay());

  const place = <PlaceButton href="/settings?tab=location" label={location?.getName() || "Choose a location"} />;
  const lines = block ? [
    ...block.candles.map(c => ({ ...c, icon: Flame, what: c.afterNightfall ? "Light candles after" : "Candle lighting" })),
    { ...block.ends, icon: Moon, what: "Havdalah" },
  ] : [];
  // What the bar at the top says: the next of these that hasn't had its day yet.
  const next = lines.find(line => startOfDay(line.date) >= today);

  const times = <>
      {block ? (
        <Card aria-label="Times" className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-lg font-bold leading-snug text-text">{title}</h2>
              <p className="text-sm text-text-muted"><span lang="he" dir="rtl">{block.hebrewDate}</span></p></div>
            <div className="-mt-2 min-w-0 shrink-0">{place}</div>
          </div>
          <dl className="mt-2 divide-y divide-line/60">
            {lines.map(line => (
              <div key={line.what + line.date.toISOString()} className="flex items-center gap-3 py-2.5">
                <line.icon className="h-5 w-5 shrink-0 text-info" aria-hidden="true" />
                <dt className="min-w-0 flex-1 text-sm text-text">
                  <span className="block font-semibold">{line.what}</span>
                  <span className="text-text-muted">{dayText(line.date, "weekday")} · {countdown(line.date, today)}</span>
                </dt>
                <dd className="text-xl font-bold tabular-nums text-info">{line.time}</dd>
              </div>
            ))}
          </dl>
          {endings.length > 1 && (
            <details className="group border-t border-line/60 text-sm">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-lg font-semibold text-brand [&::-webkit-details-marker]:hidden">Other Havdalah times<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
              <ul className="pb-2">
                {endings.map(e => (
                  <li key={e.label} className="flex min-h-9 items-center justify-between gap-3">
                    <span className={e.yours ? "font-semibold text-text" : "text-text-muted"}>{e.label}{e.yours && " · yours"}</span><span className="font-semibold tabular-nums text-text">{e.time}</span>
                  </li>
                ))}
              </ul>
              <Link href="/settings?tab=zmanim" className="inline-flex min-h-11 items-center font-semibold text-brand">Change yours</Link>
            </details>
          )}
          {location && <ShulMincha key={toIsoDate(block.ends.date)} lat={location.getLatitude()} lng={location.getLongitude()} eve={block.candles[0]!.date} last={block.ends.date} today={today} timeFormat={preferences.timeFormat} />}
          <p className="mt-3 border-t border-line/60 pt-3 text-xs leading-relaxed text-text-muted">Times are calculated. Follow your rav or local luach.</p>
        </Card>
      ) : (
        <Card className="space-y-1 p-4">
          <p className="text-sm text-text">{location ? "Times can’t be calculated for this place right now. Check your local luach." : "Choose a location to see candle lighting and Havdalah."}</p>
          {place}
        </Card>
      )}
      {upcoming.length > 0 && (
        <Card aria-label="Coming up" className="p-4">
          <h2 className="text-base font-bold text-text">Coming up</h2>
          <ul className="mt-1 divide-y divide-line/60">
            {upcoming.map(d => (
              <li key={d.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0"><span className="block font-semibold text-text">{d.name}</span>
                  <span className="text-text-muted">{dayText(d.date)}{d.kind !== "Rosh Chodesh" && d.kind !== "Holiday" ? ` · ${d.kind}` : ""}</span></span>
                <span className="shrink-0 text-text-muted">{countdown(d.date, today)}</span>
              </li>
            ))}
          </ul>
          {upcoming.some(d => d.kind === "Yom Tov") && <p className="border-t border-line/60 pt-3 text-xs text-text-muted">Yom Tov begins the evening before.</p>}
        </Card>
      )}
  </>;
  const week = <ParshaWeek key={toIsoDate(lastDay)} calendarName={block?.parsha ?? ""} day={lastDay} today={today} isIsrael={location?.getIsrael() ?? false} isSephardi={preferences.nusach === "sephardi"} />;
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <ShabbosParts key={storageScope + (block?.key ?? toIsoDate(lastDay))} blockKey={block?.key ?? ""} storageScope={storageScope} times={times} parsha={week}
        next={next && <p className="flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums text-info"><next.icon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{next.what} </span><span className="max-[379px]:sr-only">{dayText(next.date, "weekday")} </span>{next.time}</p>}
        date={toIsoDate(lastDay)} meals={mealsFor(block ? addDays(block.candles[0]!.date, 1) : lastDay, lastDay, !!block?.title.includes("Yom Kippur"))} />
    </div>
  );
}

type Part = "times" | "meals" | "todo" | "parsha";
const PARTS: readonly Part[] = ["times", "meals", "todo", "parsha"];
/** In the address, so a reload or the back button returns to the same part. */
function partFromAddress(): Part {
  const asked = new URLSearchParams(window.location.search).get("show") as Part;
  return PARTS.includes(asked) ? asked : "times";
}

interface PartsProps { blockKey: string; storageScope: string; date: string; meals: Meal[]; times: ReactNode; parsha: ReactNode; next: ReactNode }
function ShabbosParts({ blockKey, storageScope, date, meals, times, parsha, next }: PartsProps) {
  const [part, setPart] = useState(partFromAddress);
  const saved = useShabbosPlan(date, () => deviceChecklist(storageScope, blockKey));
  const left = saved.plan?.todo?.filter(i => !i.done).length ?? 0;
  const { setHere } = saved;
  useEffect(() => { if (part === "times" || part === "parsha") setHere(part, false); }, [part, setHere]);
  const count = (n: number) => n > 0 ? ` ${n}` : "";
  const button = (value: Part, label: string, icon: LucideIcon, name?: string) => (
    <ToolButton label={label} name={name} icon={icon} aria-pressed={part === value} onClick={() => {
      setPart(value);
      window.history.replaceState(null, "", value === "times" ? window.location.pathname : `?show=${value}`);
    }} />
  );
  return (
    <>
      <PageHeader title="Shabbos">
        <div className="flex shrink-0 items-center gap-3">{next}{saved.plan && <SharePlan people={saved.people} mealName={id => meals.find(m => m.id === id)?.label} onChange={saved.reload} />}</div>
      </PageHeader>
      <Card className="p-1">
        <ToolRow label="Parts of the Shabbos page" className="px-0 [&>button:first-child]:rounded-s-2xl [&>button:last-child]:rounded-e-2xl">
          {button("times", "Times", Flame)}
          {button("meals", "Meals", Utensils)}
          {button("todo", "To do" + count(left), ListChecks, left ? `To do, ${left} left` : "To do")}
          {button("parsha", "Parsha", BookOpen)}
        </ToolRow>
      </Card>
      {part === "times" && times}
      {(part === "meals" || part === "todo") && <ShabbosPlanner saved={saved} part={part} meals={meals} />}
      {part === "parsha" && parsha}
    </>
  );
}
