"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { TOGETHER, UNITS, upTo, bookmark, beforeBookmark, masechtaTotal, amountText, type Chavrusa, type Session } from "../lib/learning";
import { clockIn, type When } from "../lib/when";
import { myZone } from "../lib/api";
import { box, Field } from "./chavrusa-form";

interface Sheet { onClose: () => void; busy: boolean }

/** What came of a session. Learning and moving ahead are two things: only the second counts toward finishing. */
export function LogSheet({ c, session, learned, makeup, onSave, onClose, busy }: Sheet & { c: Chavrusa; session?: Session; learned: number; makeup?: number; onSave: (amount: number, when: When, minutes: number) => void }) {
  const isTogether = c.unit === TOGETHER;
  const [ahead, setAhead] = useState(!isTogether && session?.amount !== 0);
  const base = learned - (session?.amount ?? 0);
  const limit = Math.min(500, c.total === null ? 500 : c.total - base);
  const initial = Math.min(limit, session?.amount || makeup || c.perSession || 1);
  const [through, setThrough] = useState(bookmark(c.subject, c.unit, base + initial - 1));
  const last = beforeBookmark(c.subject, c.unit, through), moved = last === null ? null : last + 1 - base;
  const step = (n: number) => setThrough(bookmark(c.subject, c.unit, base + n - 1));
  const [when, setWhen] = useState<When>(() => session ?? clockIn(myZone(), Date.now() - c.minutes * 60_000));
  const [minutes, setMinutes] = useState(String(session?.minutes ?? c.minutes));
  const n = isTogether ? 1 : ahead ? moved : 0, length = Number(minutes);
  const valid = n !== null && (!ahead || (n > 0 && n <= limit));
  const place = ahead && valid && n && base + n !== c.total ? upTo(c.subject, c.unit, base + n) : null;
  const ok = valid && !!when.date && !!when.time && Number.isInteger(length) && length >= 5 && length <= 600;
  return (
    <ResponsiveDialog open onClose={onClose} title={`Learned with ${c.name}`} footer={<Button className="w-full" disabled={!ok || busy} onClick={() => onSave(n!, { date: when.date, time: when.time }, length)}>Save</Button>}>
      <div className="space-y-5">
        {!isTogether && <div role="group" aria-label="What happened" className="grid grid-cols-2 gap-1 rounded-2xl bg-surfaceMuted p-1">
          {([[true, "Moved ahead"], [false, "Just learned"]] as const).map(([value, label]) => <button key={label} type="button" aria-pressed={ahead === value} onClick={() => setAhead(value)} className={cn("min-h-11 rounded-lg text-base font-semibold", ahead === value ? "bg-surface text-text shadow-soft" : "text-text-muted")}>{label}</button>)}
        </div>}
        {ahead ? <div>
          <p className="text-center text-base text-text" id="through-label">You started at {bookmark(c.subject, c.unit, base)}. What’s the last {UNITS[c.unit][0]} you finished?</p>
          <div className="my-3 flex items-center justify-center gap-3">
            <Button variant="secondary" aria-label="One less" className="w-14" disabled={!valid || n === 1} onClick={() => step(n! - 1)}><Minus className="h-5 w-5" aria-hidden="true" /></Button>
            <input aria-label="Learned through" aria-describedby="through-label" inputMode={c.unit === "amud" && masechtaTotal(c.subject, c.unit) ? "text" : "numeric"} value={through} onChange={e => setThrough(e.target.value)} className="h-20 w-28 rounded-lg border border-line-strong bg-canvas text-center font-serif font-bold text-info focus:outline-none focus:ring-2 focus:ring-brand" style={{ fontSize: 34 }} />
            <Button variant="secondary" aria-label="One more" className="w-14" disabled={!valid || n! >= limit} onClick={() => step(n! + 1)}><Plus className="h-5 w-5" aria-hidden="true" /></Button>
          </div>
          {!valid && <p role="alert" className="text-sm text-destructive">Enter up to {amountText(Math.max(0, limit), c.unit)} from your current place.</p>}
          {valid && n && base + n === c.total ? <p className="mt-2 text-center text-sm text-info">{amountText(n, c.unit)}. This completes {c.subject}!</p> : null}
          {place && n && <p className="text-center text-sm text-text-muted">{amountText(n, c.unit)}. That brings you to {place}.</p>}
        </div> : !isTogether && <p className="text-center text-base leading-relaxed text-text">Chazarah, or a good conversation. It counts as a time you learned, and your place stays the same.</p>}
        {!session && <div className="grid grid-cols-2 gap-3">
          <Field label="Day"><input type="date" className={box} value={when.date} onChange={e => setWhen({ ...when, date: e.target.value })} /></Field>
          <Field label="Started"><input type="time" className={box} value={when.time} onChange={e => setWhen({ ...when, time: e.target.value })} /></Field>
        </div>}
        <Field label="Minutes"><input inputMode="numeric" className={box} value={minutes} onChange={e => setMinutes(e.target.value)} /></Field>
      </div>
    </ResponsiveDialog>
  );
}

/** Another time for a session, or the time of the siyum. */
export function WhenSheet({ title, note, start, save, onSave, onClose, busy }: Sheet & { title: string; note?: string; start: When; save: string; onSave: (when: When) => void }) {
  const [when, setWhen] = useState<When>({ date: start.date, time: start.time });
  return (
    <ResponsiveDialog open onClose={onClose} title={title} footer={<Button className="w-full" disabled={!when.date || !when.time || busy} onClick={() => onSave(when)}>{save}</Button>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day"><input type="date" className={box} value={when.date} onChange={e => setWhen({ ...when, date: e.target.value })} /></Field>
        <Field label="Time"><input type="time" className={box} value={when.time} onChange={e => setWhen({ ...when, time: e.target.value })} /></Field>
      </div>
      {note && <p className="mt-3 text-sm text-text-muted">{note}</p>}
    </ResponsiveDialog>
  );
}
