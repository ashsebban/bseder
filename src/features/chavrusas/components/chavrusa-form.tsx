"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { Matches } from "@/features/people/components/add-person";
import { Face } from "@/features/people/components/face";
import type { Person } from "@/features/people/lib/person";
import { AMOUNTS, MASECHTOS, masechtaTotal, NO_SUBJECT, TOGETHER, UNITS, bookmark, beforeBookmark, paceBy, amountText, type Chavrusa, type Details, type Unit } from "../lib/learning";
import tanach from "@hebcal/learning/tanakhNumChap.json";
import mishnah from "@hebcal/learning/mishnayot.json";
import { clockIn } from "../lib/when";
import { myZone } from "../lib/api";
import { DAYS } from "./text";

export const box = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand";
export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-sm font-semibold text-text">{label}</span>{children}{hint && <span className="block text-sm text-text-muted">{hint}</span>}</label>;
}
const whole = (text: string) => /^\d{1,5}$/.test(text.trim()) ? Number(text) : null;
const LENGTHS = [15, 20, 30, 45, 60, 75, 90, 120, 150, 180];

type Book = { group: string; name: string; unit: Unit; total: number | null };
const otherBooks: [string, Unit, number | null][] = [
  ["Kitzur Shulchan Aruch", "siman", 221], ["Mesillas Yesharim", "perek", 26],
  ["Tanya · Likkutei Amarim", "perek", 53], ["Pirkei Avos", "perek", 6],
  ["Mishnah Berurah", "siman", 697], ["Chofetz Chaim", "page", null],
];
const books: Book[] = [
  ...Object.keys(MASECHTOS).map((name): Book => ({ group: "Talmud Bavli", name, unit: "amud", total: masechtaTotal(name, "amud")! })),
  ...Object.entries(mishnah).map(([name, chapters]): Book => ({ group: "Mishnah", name: "Mishnah " + name, unit: "perek", total: chapters.length })),
  ...Object.entries(tanach).map(([name, total]): Book => ({ group: "Tanach", name, unit: "perek", total })),
  ...otherBooks.map(([name, unit, total]) => ({ group: "Halacha, Mussar & Chassidus", name, unit, total })),
];
const groups = [...new Set(books.map(b => b.group))];

const Question = ({ children }: { children: ReactNode }) => <h3 className="text-lg font-bold text-text">{children}</h3>;

export function ChavrusaForm({ now, with: who, people = [], onSave, onClose }: { now?: Chavrusa; /** Whoever it was started from. */ with?: Person; /** To pick from while typing. */ people?: readonly Person[]; onSave: (details: Details, /** Whose card it goes on. */ person?: string) => Promise<boolean>; onClose: () => void }) {
  const [name, setName] = useState(now?.name ?? who?.name ?? "");
  const [person, setPerson] = useState(who);
  const initial = now?.unit === TOGETHER ? "" : now?.subject ?? "";
  const [book, setBook] = useState(books.some(b => b.name === initial) ? initial : initial ? "custom" : "");
  const [group, setGroup] = useState(books.find(b => b.name === initial)?.group ?? book);
  const [subject, setSubject] = useState(now?.subject === NO_SUBJECT ? "" : now?.subject ?? "");
  const [unit, setUnit] = useState<Unit>(now && now.unit !== TOGETHER ? now.unit : "page");
  const [pace, setPace] = useState(now?.perSession && initial ? "amount" : "");
  const [per, setPer] = useState(String(now?.perSession || 1));
  const [end, setEnd] = useState("");
  const [total, setTotal] = useState(now?.total ? String(now.total) : "");
  const [start, setStart] = useState(now ? bookmark(now.subject, now.unit, now.already) : "1");
  const [slots, setSlots] = useState<Details["slots"]>(now?.slots ?? []);
  const [minutes, setMinutes] = useState(now?.minutes ?? 45);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const many = UNITS[unit][1];
  const talmud = book !== "custom" && Object.hasOwn(MASECHTOS, book);
  const completed = now?.sessions.reduce((sum, s) => sum + (s.status === "done" && now.unit !== TOGETHER ? s.amount ?? 0 : 0), 0) ?? 0;
  const already = beforeBookmark(subject.trim(), unit, start);
  const size = whole(total);
  const clock = clockIn(myZone(), Date.now());
  const remaining = (size ?? 0) - (already ?? 0) - completed;
  const each = pace === "date" ? paceBy(slots, clock, end, remaining) : pace === "amount" ? whole(per) : 0;

  function pick(value: string, nextUnit?: Unit) {
    const selected = books.find(b => b.name === value);
    const next = nextUnit ?? selected?.unit ?? "page";
    const title = selected?.name ?? (nextUnit ? subject : "");
    setBook(value);
    setSubject(title);
    setUnit(next);
    setStart(bookmark(title, next, 0));
    const chapters = Object.entries(mishnah).find(([name]) => "Mishnah " + name === value)?.[1];
    const count = masechtaTotal(value, next) ?? (next === "mishna" && chapters
      ? chapters.reduce((sum, n) => sum + n, 0) : selected?.unit === next ? selected.total : null);
    setTotal(count ? String(count) : "");
    if (!value) setPace("");
  }

  function toggle(day: number) {
    setSlots(slots.some(s => s.day === day) ? slots.filter(s => s.day !== day)
      : [...slots, { day, time: slots.at(-1)?.time ?? "20:00" }].sort((a, b) => a.day - b.day));
  }
  async function save() {
    const wrong = !(person?.name ?? name).trim() ? "Who are you learning with?" : group && !book ? "Choose a sefer." : book && !subject.trim() ? "Enter the sefer name."
      : book && total && (!size || size > 20000) ? "Check the total length."
      : book && (already === null || already > 20000 || (size && already >= size)) ? "Check the starting place."
      : !slots.length ? "Pick at least one day." : slots.some(s => !s.time) ? "Every day needs a time."
      : pace === "date" && !size ? "Enter the total length to calculate a pace."
      : pace === "date" && !each ? "Choose a date that includes a learning session."
      : pace && (!each || each > 500) ? "Choose a pace between 1 and 500 per meeting." : "";
    setProblem(wrong);
    if (wrong) return;
    const details: Details = {
      partnerName: (person?.name ?? name).trim().slice(0, 60), subject: subject.trim() || NO_SUBJECT, slots, minutes,
      unit: book ? unit : TOGETHER, perSession: book ? each! : 1,
      total: book ? size : null, already: book ? already! : 0,
    };
    setBusy(true);
    if (await onSave(details, person?.id)) onClose(); else setProblem("That didn’t save. Try again.");
    setBusy(false);
  }

  return (
    <ResponsiveDialog open onClose={onClose} title={now ? "Change chavrusa" : "New chavrusa"} footer={<>
      {problem && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{problem}</p>}
      <Button className="w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : now ? "Save" : "Set it up"}</Button>
    </>}>
      <div className="divide-y divide-line">
        <section className="space-y-3 pb-4">
          <Question>Who are you learning with?</Question>
          {now && (now.joined || now.hasCard) ? <div className="flex items-center gap-3"><Face person={now} /><p className="min-w-0 break-words text-base text-text">{name}</p></div>
            : person ? <div className="flex items-center gap-3"><Face person={person} /><p className="min-w-0 flex-1 break-words text-base text-text">{person.name}</p><button type="button" className="min-h-11 text-sm font-semibold text-brand" onClick={() => { setPerson(undefined); setName(""); }}>Someone else</button></div>
            : <div><input aria-label="Learning with" autoComplete="off" className={box} maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="Their name" /><Matches people={people} words={name} onPick={setPerson} /></div>}
        </section>
        <section className="space-y-3 py-4">
          <Question>What are you learning?</Question>
          <Select aria-label="Type of learning" disabled={completed > 0} value={group} onChange={e => {
            const next = e.target.value;
            setGroup(next);
            pick(next === "custom" ? next : "");
          }}>
            <option value="">Just learning together</option>
            <option value="custom">My own sefer or topic</option>
            {groups.map(category => <option key={category}>{category}</option>)}
          </Select>
          {group && group !== "custom" && <Select aria-label="Learning" disabled={completed > 0} value={book} onChange={e => pick(e.target.value)}>
            <option value="">{group === "Talmud Bavli" || group === "Mishnah" ? "Choose a masechta" : "Choose a sefer"}</option>
            {books.filter(b => b.group === group).map(b => <option key={b.name} value={b.name}>{b.name}</option>)}
          </Select>}
          {(!group || group === "custom") && <input aria-label="Sefer or topic" className={box} maxLength={80} value={subject} onChange={e => setSubject(e.target.value)} placeholder={book ? "Sefer or topic" : "Topic (optional)"} />}
          {!!book && <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Counted in">
                <Select aria-label="Counted in" disabled={completed > 0} value={unit} onChange={e => pick(book, e.target.value as Unit)}>
                  {(talmud ? ["amud", "daf"] as Unit[] : AMOUNTS).map(u => <option key={u} value={u}>{UNITS[u][1]}</option>)}
                </Select>
              </Field>
              <Field label={"Total " + many}><input className={box} aria-label={"How many " + many + " in all"} inputMode="numeric" readOnly={talmud} value={total} onChange={e => setTotal(e.target.value)} placeholder="Optional" /></Field>
            </div>
            <Field label={"Starting " + UNITS[unit][0]} hint={talmud ? "First page 2a · Last page " + MASECHTOS[book] : "Where you started, before logged sessions."}>
              <input className={box} inputMode={talmud && unit === "amud" ? "text" : "numeric"} value={start} onChange={e => setStart(e.target.value)} />
            </Field>
          </>}
        </section>
        <section className="space-y-3 py-4">
          <Question>When do you learn?</Question>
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
        </section>
        {!!book && <section className="space-y-3 pt-4">
          <Question>Set a pace <span className="text-sm font-normal text-text-muted">Optional</span></Question>
          <Select aria-label="Pace" value={pace} onChange={e => setPace(e.target.value)}>
            <option value="">Learn at our own pace</option>
            <option value="amount">Set an amount per meeting</option>
            <option value="date">Calculate from a finish date</option>
          </Select>
          {pace === "amount" && <Field label={many + " per meeting"}><input className={box} aria-label="Each time" inputMode="numeric" value={per} onChange={e => setPer(e.target.value)} /></Field>}
          {pace === "date" && <Field label="Finish by"><input className={box} type="date" min={clock.date} value={end} onChange={e => setEnd(e.target.value)} /></Field>}
          <p className="text-sm text-text-muted">{!pace ? "Your weekly goal counts meetings. Mark your place after learning to track progress toward a siyum."
            : each && slots.length ? amountText(each, unit) + " per meeting · " + amountText(each * slots.length, unit) + " per week in Goals. You can make up missed learning."
            : "Choose a schedule, total length and pace."}</p>
        </section>}
        {now && <p className="mt-4 pt-3 text-sm text-text-muted">Changes apply to future sessions{now.joined ? " for both of you" : ""}. Your recorded learning stays.</p>}
      </div>
    </ResponsiveDialog>
  );
}
