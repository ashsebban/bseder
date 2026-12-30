import { useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, ExternalLink, Plus } from "lucide-react";
import { addDays, dayText } from "@/lib/date";
import { learningReading } from "../lib/goal-programs";
import { learningId, PROGRAMS } from "../lib/learning-programs";
import type { GoalProgramKey } from "../types/goal";
import type { PrebuiltGoalDef } from "../lib/prebuilt-goals";

export function Reading({ program, date }: { program?: GoalProgramKey; date: Date }) {
  const reading = learningReading(program, date);
  if (!reading) return null;
  if (reading.parts) return <div>{reading.parts.map(part => <a key={part.label} href={part.url} target="_blank" rel="noreferrer"
    className="flex min-h-11 items-center gap-1 text-sm font-semibold text-brand">{part.label}<ExternalLink aria-hidden size={14} /></a>)}</div>;
  if (!reading.url) return <span className="block text-sm font-medium text-info">{reading.label}</span>;
  return (
    <a href={reading.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
      className="inline-flex min-h-11 max-w-full items-center gap-1 break-words text-sm font-semibold text-brand hover:underline">
      {reading.label}<ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
    </a>
  );
}

const groups = [...new Set(PROGRAMS.map(([, , group]) => group))];
export function DailyLearningList({ today, goals, added, add }: {
  today: Date;
  goals: PrebuiltGoalDef[];
  added: (id: string) => boolean;
  add: (def: PrebuiltGoalDef) => void;
}) {
  const [offset, setOffset] = useState(0);
  const date = addDays(today, offset);
  const byId = new Map(goals.map(g => [g.id, g]));
  return (
    <>
      <Link href="/chavrusas?new=1" className="flex min-h-14 items-center gap-3 rounded-lg bg-brand-soft px-3 py-2 text-brand">
        <BookOpen className="h-5 w-5" aria-hidden />
        <span className="flex-1 text-sm font-semibold">Set up a chavrusa<span className="block font-normal text-text-muted">Your sefer, schedule and pace</span></span>
        <ChevronRight className="h-4 w-4" aria-hidden />
      </Link>
      <div className="flex items-center justify-between">
        <button className="grid h-11 w-11 place-items-center text-brand" aria-label="Previous readings" onClick={() => setOffset(offset - 1)}><ChevronLeft size={18} /></button>
        <button className="min-h-11 text-sm font-bold" aria-live="polite" onClick={() => setOffset(0)}>
          {offset ? dayText(date, "full") : "Daily learning · " + dayText(today)}
          {!!offset && <span className="block text-xs text-brand">Back to today</span>}
        </button>
        <button className="grid h-11 w-11 place-items-center text-brand" aria-label="Next readings" onClick={() => setOffset(offset + 1)}><ChevronRight size={18} /></button>
      </div>
      {groups.map(group => {
        const rows = PROGRAMS.filter(([key, , section]) => group === section && byId.has(learningId(key)));
        if (!rows.length) return null;
        return (
          <section key={group} className="rounded-2xl border border-line bg-surface px-3">
            <h3 className="pt-3 text-sm font-bold text-text-muted">{group}</h3>
            <ul className="divide-y divide-line/60">
              {rows.map(([key, name, , description]) => {
                const def = byId.get(learningId(key))!;
                return <li className="flex items-center gap-2 py-2" key={key}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{name}</p>
                    <p className="text-xs text-text-muted">{description}</p>
                    {learningReading(key, date) ? <Reading program={key} date={date} /> : <p className="text-sm text-text-muted">No reading listed</p>}
                  </div>
                  {added(def.id) ? <span className="text-xs font-semibold text-success">Added</span> :
                    <button type="button" aria-label={"Add " + name} onClick={() => add(def)} className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-brand">
                      <Plus size={16} aria-hidden />Add
                    </button>}
                </li>;
              })}
            </ul>
          </section>
        );
      })}
      <p className="text-sm text-text-muted">Schedules by <a href="https://www.hebcal.com/learning/" target="_blank" rel="noreferrer" className="text-brand underline">Hebcal</a>. Readings open on Sefaria or Chabad when available.</p>
    </>
  );
}
