"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChevronRight, Flame, ListChecks, Moon, ShoppingBasket, Utensils, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-bar";
import { ToolButton, ToolRow } from "@/components/ui/tool-row";
import { AddBox, TickList } from "@/components/ui/tick-list";
import { PlaceButton } from "@/features/shuls/components/place-button";
import { cn } from "@/lib/cn";
import { addDays, dayText, getRelativeDayLabel, startOfDay, toIsoDate } from "@/lib/date";
import { resolveLocation } from "@/features/calendar/lib/locations";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { parshaForCalendar } from "../content/parshiyos";
import { ParshaArt } from "./parsha-art";
import { checklistFor, loadChecklist, saveChecklist, type Checklist } from "../lib/checklist";
import { mealsFor, type Meal } from "../lib/plan";
import { useShabbosPlan } from "../lib/use-shabbos-plan";
import { getNextShabbos, getUpcomingDays } from "../lib/shabbos-times";
import { ShabbosPlanner } from "./shabbos-planner";

const tile = "flex min-h-40 flex-col rounded-2xl p-4 transition-transform hover:-translate-y-0.5 active:scale-[.98] motion-reduce:transform-none motion-reduce:transition-none";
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
  const parsha = parshaForCalendar(block?.parsha);
  // The calendar library writes "Shemot". Use our own spelling, so the page says it one way.
  const title = block && parsha ? block.title.replace(block.parsha, parsha.name) : block?.title;
  if (!now) return <p role="status" className="py-8 text-sm text-text-muted">Loading times…</p>;
  const today = startOfDay(now);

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
          <p className="border-t border-line/60 pt-3 text-xs leading-relaxed text-text-muted">
            Times are calculated. Follow your rav or local luach. <Link href="/settings?tab=zmanim" className="font-semibold text-brand">Change when Shabbos ends</Link>
          </p>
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
  const week = (
      <section aria-labelledby="parsha-heading" className="space-y-2 py-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="parsha-heading" className="text-lg font-bold text-text">{parsha ? `Parshas ${parsha.name}` : "Parsha"}</h2>
          <Link href="/shabbos/parsha" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">
            Other weeks<ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {parsha && (
          <div className="grid grid-cols-2 gap-3">
            <Link href={`/shabbos/parsha/${parsha.slug}`} className={cn(tile, "bg-brand-soft text-brand")}>
              <ParshaArt part="story" className="h-14 w-24" />
              <span className="pt-3"><span className="block text-lg font-bold leading-tight text-text">Parsha Summary</span>
                <span className="mt-1 block text-sm leading-snug text-text">What happened, in {parsha.steps.length} short steps</span></span>
            </Link>
            <Link href={`/shabbos/parsha/${parsha.slug}?part=dvar-torah`} className={cn(tile, "theme-know-tile bg-accent-soft")}>
              <ParshaArt part="dvar-torah" className="h-14 w-24" />
              <span className="pt-3"><span className="block text-lg font-bold leading-tight text-text">Back Pocket Dvar Torah</span>
                <span className="mt-1 block text-sm leading-snug text-text">{parsha.dvarTorah.title}</span></span>
            </Link>
          </div>
        )}
      </section>
  );
  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <PageHeader title="Shabbos">
        {next && <p className="flex shrink-0 items-center gap-1.5 text-sm font-semibold tabular-nums text-info"><next.icon className="h-4 w-4" aria-hidden="true" /><span className="sr-only">{next.what} </span>{dayText(next.date, "weekday")} {next.time}</p>}
      </PageHeader>
      <ShabbosParts key={storageScope + (block?.key ?? "")} blockKey={block?.key ?? ""} storageScope={storageScope} times={times} parsha={week}
        date={block ? toIsoDate(block.ends.date) : null}
        meals={block ? mealsFor(addDays(block.candles[0]!.date, 1), block.ends.date, block.title.includes("Yom Kippur")) : []} />
    </div>
  );
}

type Part = "times" | "meals" | "shopping" | "todo" | "parsha";
const PARTS: readonly Part[] = ["times", "meals", "shopping", "todo", "parsha"];
/** In the address, so a reload or the back button returns to the same part. */
function partFromAddress(): Part {
  const asked = new URLSearchParams(window.location.search).get("show") as Part;
  return PARTS.includes(asked) ? asked : "times";
}

interface PartsProps { blockKey: string; storageScope: string; date: string | null; meals: Meal[]; times: ReactNode; parsha: ReactNode }
function ShabbosParts({ blockKey, storageScope, date, meals, times, parsha }: PartsProps) {
  const [part, setPart] = useState(partFromAddress);
  const saved = useShabbosPlan(date);
  const prep = usePrepList(storageScope, blockKey);
  const count = (n: number) => n > 0 ? ` ${n}` : "";
  const toBuy = saved.plan?.shopping.filter(i => !i.done).length ?? 0;
  const show = !date && (part === "meals" || part === "shopping") ? "times" : part;
  const button = (value: Part, label: string, icon: LucideIcon, name?: string) => (
    <ToolButton label={label} name={name} icon={icon} aria-pressed={show === value} onClick={() => {
      setPart(value);
      window.history.replaceState(null, "", value === "times" ? window.location.pathname : `?show=${value}`);
    }} />
  );
  return (
    <>
      <Card className="p-1">
        <ToolRow label="Parts of the Shabbos page" className="px-0">
          {button("times", "Times", Flame)}
          {date && button("meals", "Meals", Utensils)}
          {date && button("shopping", "Shopping" + count(toBuy), ShoppingBasket, toBuy ? `Shopping, ${toBuy} to buy` : "Shopping")}
          {button("todo", "To do" + count(prep.left), ListChecks, prep.left ? `To do, ${prep.left} left` : "To do")}
          {button("parsha", "Parsha", BookOpen)}
        </ToolRow>
      </Card>
      {show === "times" && times}
      {(show === "meals" || show === "shopping") && <ShabbosPlanner saved={saved} part={show} meals={meals} />}
      {show === "todo" && <PrepList {...prep} />}
      {show === "parsha" && parsha}
    </>
  );
}

function usePrepList(storageScope: string, blockKey: string) {
  const [saved, setSaved] = useState<Checklist>(() => loadChecklist(storageScope));
  const [error, setError] = useState(false);
  const list = checklistFor(saved, blockKey);
  function update(next: Checklist) {
    setSaved(next);
    setError(!saveChecklist(storageScope, next));
  }
  return { list, error, update, left: list.items.filter(i => !list.done.includes(i.id)).length };
}

function PrepList({ list, error, update }: ReturnType<typeof usePrepList>) {
  const isDone = (id: string) => list.done.includes(id);
  const without = (id: string) => list.done.filter(other => other !== id);

  return (
    <Card aria-label="Getting ready" className="p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-text">Getting ready</h2>
        {list.items.length > 0 && <p className="text-sm tabular-nums text-text-muted">{list.items.filter(i => isDone(i.id)).length} of {list.items.length}</p>}
      </div>
      <TickList items={list.items.map(item => ({ ...item, done: isDone(item.id) }))}
        onToggle={id => update({ ...list, done: isDone(id) ? without(id) : [...list.done, id] })}
        onRemove={id => update({ ...list, items: list.items.filter(i => i.id !== id), done: without(id) })} />
      <AddBox label="Add something to do" placeholder="Add something" onAdd={text => update({ ...list, items: [...list.items, { id: crypto.randomUUID(), text }] })} />
      {error && <p role="alert" className="mt-2 text-sm text-destructive">Couldn’t save on this device.</p>}
      <p className="mt-3 text-xs leading-relaxed text-text-muted">The ticks clear after each Shabbos or Yom Tov. This list is saved on this device only.</p>
    </Card>
  );
}
