"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { AMOUNTS, MASECHTOS, masechtaTotal, NO_SUBJECT, TOGETHER, UNITS, upTo, type Chavrusa, type Details, type Unit } from "../lib/learning";
import { DAYS } from "./text";

export const box = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-sm font-semibold text-text">{label}</span>{children}{hint && <span className="block text-sm text-text-muted">{hint}</span>}</label>;
}
const whole = (text: string) => /^\d{1,5}$/.test(text.trim()) ? Number(text) : null;
const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 120, 150, 180];

/** Sets one up, or changes it. */
export function ChavrusaForm({ now, onSave, onClose }: { now?: Chavrusa; onSave: (details: Details) => Promise<boolean>; onClose: () => void }) {
  const [finishing, setFinishing] = useState(!!now && now.unit !== TOGETHER);
  const [name, setName] = useState(now?.name ?? "");
  const [masechta, setMasechta] = useState(now ? (now.subject in MASECHTOS ? now.subject : "") : "");
  const [subject, setSubject] = useState(now?.subject ?? "");
  const [unit, setUnit] = useState<Unit>(now && now.unit !== TOGETHER ? now.unit : "amud");
  const [per, setPer] = useState(String(now?.perSession ?? 1));
  const [total, setTotal] = useState(now?.total ? String(now.total) : "");
  const [already, setAlready] = useState(now?.already ? String(now.already) : "");
  const [slots, setSlots] = useState<Details["slots"]>(now?.slots ?? []);
  const [minutes, setMinutes] = useState(now?.minutes ?? 45);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const many = UNITS[unit][1];

  function pick(nextMasechta: string, nextUnit: Unit) {
    setMasechta(nextMasechta);
    setUnit(nextUnit);
    const size = masechtaTotal(nextMasechta, nextUnit);
    if (nextMasechta) setSubject(nextMasechta); else if (masechta) setSubject("");
    if (size) setTotal(String(size)); else if (masechta && !nextMasechta) setTotal("");
  }
  const toggle = (day: number) => setSlots(slots.some(s => s.day === day) ? slots.filter(s => s.day !== day) : [...slots, { day, time: slots.at(-1)?.time ?? "20:00" }].sort((a, b) => a.day - b.day));
  async function save() {
    const together: Details = { partnerName: name.trim(), subject: subject.trim() || NO_SUBJECT, unit: TOGETHER, perSession: 1, total: null, already: 0, slots, minutes };
    const details: Details = !finishing ? together : { partnerName: name.trim(), subject: subject.trim(), unit, perSession: whole(per) ?? 0, total: total.trim() ? whole(total) : null, already: whole(already || "0") ?? 0, slots, minutes };
    const wrong = !details.partnerName ? "Who are you learning with?" : !details.subject ? "What are you learning?" : !details.perSession || details.perSession > 500 ? `How many ${many} each time?`
      : total.trim() && !details.total ? `Check how many ${many} there are.` : details.total && details.already >= details.total ? "You’ve already learned all of it. Check those two numbers." : !slots.length ? "Pick at least one day." : slots.some(s => !s.time) ? "Every day needs a time." : "";
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    if (await onSave(details)) onClose(); else setProblem("That didn’t save. Try again.");
    setBusy(false);
  }
  // Numbers already entered were in this unit, so it stays.
  const isCounted = !!now && now.unit !== TOGETHER && now.sessions.some(s => s.status === "done" && s.amount);
  const place = upTo(subject, unit, whole(already || "0") ?? 0);

  return (
    <ResponsiveDialog open onClose={onClose} title={now ? "Change chavrusa" : "New chavrusa"} footer={<>
      {problem && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : now ? "Save" : "Set it up"}</Button>
    </>}>
      <div className="space-y-5">
        {!now?.joined && <Field label="Learning with"><input className={box} maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="Their name" /></Field>}
        <fieldset>
          <legend className="text-sm font-semibold text-text">Keep track of</legend>
          <div className="mt-1 grid gap-2">
            {([[false, "Learning together", "How often and how long. Nothing to finish."], [true, "Finishing something", "How much you’ve covered, up to a siyum."]] as const).map(([value, title, about]) => (
              <button key={title} type="button" aria-pressed={finishing === value} onClick={() => setFinishing(value)} className={cn("min-h-14 rounded-lg border px-3 py-2 text-left", finishing === value ? "border-brand bg-brand-soft" : "border-line")}>
                <span className="block text-base font-semibold text-text">{title}</span><span className="block text-sm text-text-muted">{about}</span></button>
            ))}
          </div>
        </fieldset>
        {!finishing && <Field label="What are you learning?" hint="You can leave this empty."><input className={box} maxLength={80} value={subject === NO_SUBJECT ? "" : subject} onChange={e => { setSubject(e.target.value); setMasechta(""); }} placeholder="Parsha, halacha, whatever comes up" /></Field>}
        {finishing && <>
        <Field label="Learning">
          <Select aria-label="Learning" value={masechta} onChange={e => pick(e.target.value, e.target.value && unit !== "daf" ? "amud" : unit)}>
            <option value="">Something else</option>
            {Object.keys(MASECHTOS).map(m => <option key={m} value={m}>{m}</option>)}
          </Select>
        </Field>
        {!masechta && <Field label="What is it?"><input className={box} maxLength={80} value={subject} onChange={e => setSubject(e.target.value)} placeholder="Mishna Berurah, Tanya, Chumash…" /></Field>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Each time"><input className={box} inputMode="numeric" value={per} onChange={e => setPer(e.target.value)} /></Field>
          <Field label="Counted in">
            <Select aria-label="Counted in" disabled={isCounted} value={unit} onChange={e => pick(masechta, e.target.value as Unit)}>
              {(masechta ? ["amud", "daf"] as Unit[] : AMOUNTS).map(u => <option key={u} value={u}>{UNITS[u][1]}</option>)}
            </Select>
          </Field>
          <Field label={`How many ${many} in all`}><input className={box} inputMode="numeric" value={total} onChange={e => setTotal(e.target.value)} placeholder="If it ends" /></Field>
          <Field label="Already learned" hint={already && place ? `Up to ${place}` : undefined}><input className={box} inputMode="numeric" value={already} onChange={e => setAlready(e.target.value)} placeholder="0" /></Field>
        </div>
        </>}
        <fieldset>
          <legend className="text-sm font-semibold text-text">Days</legend>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {DAYS.map((day, i) => {
              const on = slots.some(s => s.day === i);
              return <button key={day} type="button" aria-pressed={on} aria-label={day} onClick={() => toggle(i)} className={cn("min-h-11 rounded-lg border text-sm font-semibold", on ? "border-brand bg-brand text-onBrand" : "border-line text-text-muted")}>{i === 6 ? "שבת" : day}</button>;
            })}
          </div>
          {slots.length > 0 && <ul className="mt-2 space-y-2">
            {slots.map(s => (
              <li key={s.day}><label className="flex items-center gap-3"><span className="w-20 shrink-0 text-base text-text">{DAYS[s.day]}</span>
                <input type="time" className={box} value={s.time} onChange={e => setSlots(slots.map(x => x.day === s.day ? { ...x, time: e.target.value } : x))} /></label></li>
            ))}
          </ul>}
        </fieldset>
        <Field label="How long">
          <Select aria-label="How long" value={minutes} onChange={e => setMinutes(Number(e.target.value))}>{[...new Set([...LENGTHS, minutes])].sort((a, b) => a - b).map(m => <option key={m} value={m}>{m} minutes</option>)}</Select>
        </Field>
        {now && <p className="text-sm text-text-muted">New days, times or amounts replace the sessions still ahead{now.joined ? `, for ${now.name} too` : ""}. What you’ve learned stays.{finishing === (now.unit === TOGETHER) && now.sessions.some(s => s.status === "done") ? finishing ? " Times you already learned stay, with nothing counted toward finishing." : " The times you learned stay, but not how much you covered." : ""}</p>}
      </div>
    </ResponsiveDialog>
  );
}
