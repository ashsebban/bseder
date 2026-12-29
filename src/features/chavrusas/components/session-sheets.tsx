"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { UNITS, upTo, type Chavrusa, type Session } from "../lib/learning";
import { clockIn, type When } from "../lib/when";
import { myZone } from "../lib/api";
import { box, Field } from "./chavrusa-form";

const clean = (text: string) => { const n = Number(text); return /^\d{1,3}$/.test(text.trim()) && n >= 1 && n <= 500 ? n : null; };
interface Sheet { onClose: () => void; busy: boolean }

/** How much they learned. Without a session, also when. */
export function LogSheet({ c, session, learned, onSave, onClose, busy }: Sheet & { c: Chavrusa; session?: Session; learned: number; onSave: (amount: number, when: When, minutes: number) => void }) {
  const [amount, setAmount] = useState(String(session?.amount ?? c.perSession));
  const [when, setWhen] = useState<When>(() => session ?? clockIn(myZone(), Date.now() - c.minutes * 60_000));
  const [minutes, setMinutes] = useState(String(session?.minutes ?? c.minutes));
  const n = clean(amount), length = Number(minutes), before = learned - (session?.amount ?? 0);
  const place = n ? upTo(c.subject, c.unit, before + n) : null;
  const ok = n !== null && !!when.date && !!when.time && Number.isInteger(length) && length >= 5 && length <= 600;
  return (
    <ResponsiveDialog open onClose={onClose} title={`Learned with ${c.name}`} footer={<Button className="w-full" disabled={!ok || busy} onClick={() => onSave(n!, { date: when.date, time: when.time }, length)}>Save</Button>}>
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-text" id="amount-label">How many {UNITS[c.unit][1]}?</p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <Button variant="secondary" aria-label="One less" className="w-14" disabled={!n || n < 2} onClick={() => setAmount(String(n! - 1))}><Minus className="h-5 w-5" aria-hidden="true" /></Button>
            <input aria-labelledby="amount-label" inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value)} className="h-16 w-24 rounded-lg border border-line bg-surface text-center text-3xl font-bold tabular-nums text-text focus:outline-none focus:ring-2 focus:ring-brand" />
            <Button variant="secondary" aria-label="One more" className="w-14" disabled={!n || n >= 500} onClick={() => setAmount(String(n! + 1))}><Plus className="h-5 w-5" aria-hidden="true" /></Button>
          </div>
          {place && <p className="mt-2 text-center text-sm text-text-muted">That brings you to {place}.</p>}
        </div>
        {!session && <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Day"><input type="date" className={box} value={when.date} onChange={e => setWhen({ ...when, date: e.target.value })} /></Field>
            <Field label="Started"><input type="time" className={box} value={when.time} onChange={e => setWhen({ ...when, time: e.target.value })} /></Field>
          </div>
          <Field label="Minutes"><input inputMode="numeric" className={box} value={minutes} onChange={e => setMinutes(e.target.value)} /></Field>
        </>}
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
