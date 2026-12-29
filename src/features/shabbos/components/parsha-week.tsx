"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, Headphones, ScrollText, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { parshaForCalendar } from "../content/parshiyos";
import { readingOn, shiurimFor } from "../lib/reading";
import { ParshaArt } from "./parsha-art";

const tile = "flex min-h-40 flex-col rounded-2xl p-4 transition-transform hover:-translate-y-0.5 active:scale-[.98] motion-reduce:transform-none motion-reduce:transition-none";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Shabbos"];

/** Everything for the coming Shabbos's parsha. The Torah reading works every week, also before we've written one. */
export default function ParshaWeek({ calendarName, day, today, isIsrael, isSephardi }: { calendarName: string; day: Date; today: Date; isIsrael: boolean; isSephardi: boolean }) {
  const parsha = parshaForCalendar(calendarName);
  const [reading] = useState(() => readingOn(day, isIsrael, isSephardi));
  const [picked, setPicked] = useState(today.getDay());
  const byDay = reading?.aliyos.length === 7 && !!calendarName;
  const aliya = reading?.aliyos[picked];
  const shiurim = shiurimFor(calendarName);
  return (
    <section aria-labelledby="parsha-heading" className="space-y-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <h2 id="parsha-heading" className="text-lg font-bold text-text">{calendarName ? `Parshas ${parsha?.name ?? calendarName}` : "Torah reading"}</h2>
        <Link href="/shabbos/parsha" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">Other weeks<ChevronRight className="h-4 w-4" aria-hidden="true" /></Link>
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
      {parsha && (
        <Card aria-label="Ask the table" className="p-4">
          <h3 className="text-sm font-semibold text-text-muted">Ask the table</h3>
          <p className="mt-1 text-base leading-relaxed text-text">{parsha.dvarTorah.askTheTable}</p>
        </Card>
      )}
      {byDay && aliya && (
        <Card aria-label="An aliyah a day" className="p-4">
          <h3 className="text-base font-bold text-text">An aliyah a day</h3>
          <div role="group" aria-label="Day" className="mt-2 grid grid-cols-7 gap-1">
            {reading.aliyos.map((a, i) => (
              <button key={a.name} type="button" aria-pressed={i === picked} aria-label={`${DAYS[i]}: ${a.name}${i === today.getDay() ? ", today" : ""}`} onClick={() => setPicked(i)}
                className={cn("flex min-h-12 flex-col items-center justify-center rounded-lg text-sm font-semibold", i === picked ? "bg-brand-soft text-text" : "text-text-muted")}>
                {i === 6 ? "שבת" : DAYS[i]}<span aria-hidden="true" className={cn("mt-1 h-1.5 w-1.5 rounded-full", i === today.getDay() ? "bg-info" : "bg-transparent")} />
              </button>
            ))}
          </div>
          <a href={aliya.url} target="_blank" rel="noreferrer" className="mt-2 flex min-h-12 items-center gap-3 text-text">
            <span className="min-w-0 flex-1"><span className="block text-base font-bold">{aliya.name}</span><span className="block text-sm text-text-muted">{aliya.where}</span></span>
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand">Read with Rashi<ChevronRight className="h-4 w-4" aria-hidden="true" /></span>
          </a>
        </Card>
      )}
      {reading && (
        <Card aria-label="Learn more" className="divide-y divide-line/60 px-4 py-1">
          <Out icon={BookOpen} href={reading.whole} title={calendarName ? "The whole parsha" : "The whole reading"} from="Hebrew, English and Rashi, on Sefaria" />
          {reading.haftarah && <Out icon={ScrollText} href={reading.haftarah.url} title="Haftarah" from={`${reading.haftarah.where}, on Sefaria. Some shuls read another one.`} />}
          {shiurim && <Out icon={Headphones} href={shiurim} title="Listen to a shiur" from="From a few minutes to an hour, on YUTorah" />}
        </Card>
      )}
    </section>
  );
}

function Out({ icon: Icon, href, title, from }: { icon: LucideIcon; href: string; title: string; from: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 py-2.5">
      <Icon className="h-5 w-5 shrink-0 text-info" aria-hidden="true" />
      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-text">{title}</span><span className="block text-sm text-text-muted">{from}</span></span>
      <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
    </a>
  );
}
