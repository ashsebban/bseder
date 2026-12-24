"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Flame, MapPin, Moon, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { addDays, getRelativeDayLabel, startOfDay, toIsoDate } from "@/lib/date";
import { resolveLocation } from "@/features/calendar/lib/locations";
import type { CalendarPreferences } from "@/features/settings/types/calendar-preferences";
import { parshaForCalendar } from "../content/parshiyos";
import { ParshaArt } from "./parsha-art";
import { checklistFor, loadChecklist, saveChecklist, type Checklist } from "../lib/checklist";
import { mealsFor } from "../lib/plan";
import { getNextShabbos, getUpcomingDays } from "../lib/shabbos-times";
import { ShabbosPlanner } from "./shabbos-planner";

const card = "rounded-2xl border border-line bg-white p-4";
const tile = "flex min-h-44 flex-col rounded-3xl p-4 transition-transform hover:-translate-y-0.5 active:scale-[.98] motion-reduce:transform-none motion-reduce:transition-none";
const weekday = (date: Date) => date.toLocaleDateString("en-US", { weekday: "long" });
const shortDate = (date: Date) => date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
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
  if (!now) return <p role="status" className="py-8 text-sm text-text-muted">Loading times…</p>;
  const today = startOfDay(now);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-3">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h1 className="text-xl font-bold tracking-tight text-text md:text-2xl">Shabbos</h1>
        <Link href="/settings?tab=location" className="flex min-h-11 items-center gap-1.5 text-sm text-text-muted hover:text-brand">
          <MapPin className="h-4 w-4" aria-hidden="true" />{location?.getName() || "Choose a location"}
        </Link>
      </header>

      {block ? (
        <section aria-label="Times" className={card}>
          <h2 className="text-lg font-bold leading-snug text-text">{block.title}</h2>
          <p className="mt-0.5 text-sm text-text-muted"><span lang="he" dir="rtl">{block.hebrewDate}</span></p>
          <dl className="mt-3 divide-y divide-line/60">
            {block.candles.map(c => (
              <div key={c.date.toISOString()} className="flex items-center gap-3 py-3">
                <Flame className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <dt className="min-w-0 flex-1 text-sm text-text">
                  <span className="block font-semibold">{c.afterNightfall ? "Light candles after" : "Candle lighting"}</span>
                  <span className="text-text-muted">{weekday(c.date)} · {countdown(c.date, today)}</span>
                </dt>
                <dd className="text-xl font-bold tabular-nums text-brand">{c.time}</dd>
              </div>
            ))}
            <div className="flex items-center gap-3 py-3">
              <Moon className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <dt className="min-w-0 flex-1 text-sm text-text">
                <span className="block font-semibold">Havdalah</span>
                <span className="text-text-muted">{weekday(block.ends.date)} · {countdown(block.ends.date, today)}</span>
              </dt>
              <dd className="text-xl font-bold tabular-nums text-brand">{block.ends.time}</dd>
            </div>
          </dl>
          <p className="border-t border-line/60 pt-3 text-xs leading-relaxed text-text-muted">
            Times are calculated. Follow your rav or local luach. <Link href="/settings?tab=zmanim" className="font-semibold text-brand">Change when Shabbos ends</Link>
          </p>
        </section>
      ) : (
        <section className={card}>
          <p className="text-sm text-text">{location ? "Times can’t be calculated for this place right now. Check your local luach." : "Choose a location to see candle lighting and Havdalah."}</p>
        </section>
      )}

      {preferences.gender === "female" && block && (
        <ShabbosPlanner key={block.key} date={toIsoDate(block.ends.date)} title={`Plan ${block.title}`}
          meals={mealsFor(addDays(block.candles[0]!.date, 1), block.ends.date, block.title.includes("Yom Kippur"))} />
      )}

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
              <span className="mt-auto pt-4"><span className="block text-lg font-bold leading-tight text-text">Parsha Summary</span>
                <span className="mt-1 block text-sm leading-snug text-text">What happened, in {parsha.steps.length} short steps</span></span>
            </Link>
            <Link href={`/shabbos/parsha/${parsha.slug}?part=dvar-torah`} className={cn(tile, "bg-warning-soft text-warning-strong")}>
              <ParshaArt part="dvar-torah" className="h-14 w-24" />
              <span className="mt-auto pt-4"><span className="block text-lg font-bold leading-tight text-text">Back Pocket Dvar Torah</span>
                <span className="mt-1 block text-sm leading-snug text-text">{parsha.dvarTorah.title}</span></span>
            </Link>
          </div>
        )}
      </section>

      <PrepList key={storageScope} blockKey={block?.key ?? ""} storageScope={storageScope} />

      {upcoming.length > 0 && (
        <section aria-label="Coming up" className={card}>
          <h2 className="text-base font-bold text-text">Coming up</h2>
          <ul className="mt-1 divide-y divide-line/60">
            {upcoming.map(d => (
              <li key={d.name} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0"><span className="block font-semibold text-text">{d.name}</span>
                  <span className="text-text-muted">{shortDate(d.date)}{d.kind !== "Rosh Chodesh" && d.kind !== "Holiday" ? ` · ${d.kind}` : ""}</span></span>
                <span className="shrink-0 text-text-muted">{countdown(d.date, today)}</span>
              </li>
            ))}
          </ul>
          {upcoming.some(d => d.kind === "Yom Tov") && <p className="border-t border-line/60 pt-3 text-xs text-text-muted">Yom Tov begins the evening before.</p>}
        </section>
      )}
    </div>
  );
}

function PrepList({ blockKey, storageScope }: { blockKey: string; storageScope: string }) {
  const [saved, setSaved] = useState<Checklist>(() => loadChecklist(storageScope));
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const list = checklistFor(saved, blockKey);
  function update(next: Checklist) {
    setSaved(next);
    setError(!saveChecklist(storageScope, next));
  }
  function add() {
    const value = text.trim();
    if (!value) return;
    update({ ...list, items: [...list.items, { id: crypto.randomUUID(), text: value }] });
    setText("");
  }
  const doneCount = list.items.filter(i => list.done.includes(i.id)).length;

  return (
    <section aria-label="Getting ready" className={card}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-text">Getting ready</h2>
        {list.items.length > 0 && <p className="text-sm tabular-nums text-text-muted">{doneCount} of {list.items.length}</p>}
      </div>
      <ul className="mt-1 divide-y divide-line/60">
        {list.items.map(item => {
          const done = list.done.includes(item.id);
          return (
            <li key={item.id} className="flex items-center">
              <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 text-sm">
                <input type="checkbox" checked={done} className="peer sr-only"
                  onChange={() => update({ ...list, done: done ? list.done.filter(id => id !== item.id) : [...list.done, item.id] })} />
                <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40", done ? "border-brand bg-brand text-white" : "border-line")}>
                  {done && <Check className="h-4 w-4" />}
                </span>
                <span className={cn("min-w-0 break-words", done ? "text-text-muted line-through" : "text-text")}>{item.text}</span>
              </label>
              <button type="button" aria-label={`Remove ${item.text}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:text-text"
                onClick={() => update({ ...list, items: list.items.filter(i => i.id !== item.id), done: list.done.filter(id => id !== item.id) })}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={e => { e.preventDefault(); add(); }}>
        <input aria-label="Add something to do" placeholder="Add something" maxLength={120} value={text} onChange={e => setText(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand/20" />
        <Button type="submit" variant="secondary" className="min-h-11 gap-1.5" disabled={!text.trim()}><Plus className="h-4 w-4" aria-hidden="true" />Add</Button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs text-text">Couldn’t save on this device.</p>}
      <p className="mt-3 text-xs leading-relaxed text-text-muted">The ticks clear after each Shabbos or Yom Tov. This list is saved on this device only.</p>
    </section>
  );
}
