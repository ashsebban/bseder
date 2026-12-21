"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Clock, X } from "lucide-react";
import { todayIso, toIsoDate } from "@/lib/date";
import type { CompletionLog } from "../lib/completion-log";

const field = "mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-xl border border-line bg-white px-2 text-base text-text";
const dayName = (iso: string) => new Date(iso+"T12:00:00").toLocaleDateString("en-US", {weekday:"long",month:"short",day:"numeric"});
export function CompletionSheet({title, day, duration, havdalah, onSave, onClose}: {
  title: string; day: string; duration: number; havdalah: boolean;
  onSave: (log: CompletionLog) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState(day);
  const [finish, setFinish] = useState("");
  const [mins, setMins] = useState(String(duration));
  const [justNow, setJustNow] = useState(false);
  const today = todayIso();
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { el.close(); document.body.style.overflow = overflow; };
  }, []);
  const end = new Date(date+"T"+finish+":00");
  const start = new Date(end.getTime() - Number(mins)*60000);
  const validDuration = Number.isInteger(Number(mins)) && Number(mins)>0 && Number(mins)<=1440;
  const validEnd = Number.isFinite(end.getTime()) && end.getTime() <= Date.now() && date>=day && date<=today;
  const clock = (d: Date) => d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
  function now() {
    const d = new Date();
    setDate(toIsoDate(d));
    setFinish(d.toTimeString().slice(0,5));
    setJustNow(true);
  }
  return <dialog ref={dialog} aria-labelledby="completion-title" onCancel={e=>{e.preventDefault();onClose();}}
    onClick={e=>{if(e.target===e.currentTarget)onClose();}}
    className="fixed inset-x-0 bottom-0 top-auto mx-auto my-0 max-h-[90dvh] w-full max-w-lg overflow-auto rounded-t-3xl border-0 bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/40">
    <form className="space-y-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onSubmit={e=>{
      e.preventDefault();
      if(validEnd && validDuration) onSave({date, finish, duration:Number(mins)});
    }}>
      <header className="flex items-center justify-between gap-2">
        <div><p className="text-xs font-medium text-text-muted">{dayName(day)} · Checklist</p>
          <h2 id="completion-title" className="text-xl font-bold">When did you finish {title}?</h2></div>
        <button type="button" onClick={onClose} aria-label="Cancel completion" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand/10"><X className="h-5 w-5"/></button>
      </header>
      {day<today && <label className="block text-sm font-semibold">Date completed
        <input className={field} type="date" required min={day} max={today} value={date}
          onChange={e=>{setDate(e.target.value);setJustNow(false);}}/>
        <span className="mt-1 block text-xs font-normal text-text-muted">{havdalah ?
          "Choose Saturday night or the date you actually did Havdalah. This stays on Saturday’s checklist." :
          "This stays on the original checklist even if you finished later."}</span>
      </label>}
      {date===today && <button type="button" aria-pressed={justNow} onClick={now}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand/10 text-sm font-semibold text-brand">
        <Clock className="h-4 w-4"/>Just finished</button>}
      <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
        <label className="min-w-0">Finished at<input type="time" required className={field} value={finish}
          onChange={e=>{setFinish(e.target.value);setJustNow(false);}}/></label>
        <label className="min-w-0">Minutes spent<input type="number" inputMode="numeric" required min={1} max={1440} className={field} value={mins} onChange={e=>setMins(e.target.value)}/></label>
      </div>
      <div role="status" className="text-sm text-text-muted">
        {finish && !validEnd ? "Choose a finish time that has already passed." : finish && validDuration ?
          <span>{toIsoDate(start)!==date ? dayName(toIsoDate(start))+" " : ""}{clock(start)} – {clock(end)} · {mins} min</span> :
          "Without a time, this will only be checked off."}
      </div>
      <button type="submit" disabled={!validEnd||!validDuration} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-white disabled:opacity-40"><Check className="h-4 w-4"/>Save completion</button>
      <button type="button" disabled={!date||date<day||date>today} className="min-h-11 w-full text-sm font-semibold text-brand" onClick={()=>onSave({date})}>Done without a time</button>
    </form>
  </dialog>;
}
