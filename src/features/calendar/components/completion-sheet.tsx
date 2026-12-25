"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Check, ChevronDown, Clock, X } from "lucide-react";
import { todayIso, toIsoDate } from "@/lib/date";
import type { CompletionLog } from "../lib/completion-log";

// Keep native iOS pickers inside a fixed-size hit area. Their intrinsic
// width and internal padding must not participate in the form grid.
const field = "relative mt-1.5 flex h-12 w-full min-w-0 items-center justify-center gap-2 overflow-hidden rounded-lg border border-line bg-surface px-2 text-base font-medium tabular-nums text-text focus-within:border-brand focus-within:ring-1 focus-within:ring-brand";
const picker = "absolute inset-0 m-0 box-border h-full w-full min-w-0 max-w-full cursor-pointer appearance-none border-0 p-0 text-base opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full";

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
    el.querySelector<HTMLElement>("h2")?.focus({preventScroll:true});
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
    className="fixed inset-x-0 bottom-0 top-auto mx-auto my-0 max-h-[92dvh] w-full max-w-lg overflow-hidden rounded-t-2xl border-0 bg-surface p-0 text-text shadow-xl backdrop:bg-shade/40 sm:inset-y-0 sm:my-auto sm:rounded-2xl">
    <form className="flex max-h-[92dvh] min-w-0 flex-col" onSubmit={e=>{
      e.preventDefault();
      if(validEnd && validDuration) onSave({date, finish, duration:Number(mins)});
    }}>
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <h2 id="completion-title" tabIndex={-1} style={{outline:"none"}} className="break-words text-lg font-bold leading-tight">Log {title}</h2>
          <p className="mt-1 text-xs text-text-muted">{dayName(day)} checklist</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cancel completion" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand/10"><X className="h-5 w-5"/></button>
      </header>
      <div className="min-h-0 min-w-0 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 text-sm font-semibold">
        {day<today && <div>
          <label className="block min-w-0">Date completed
            <span className={field}>
              <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-brand"/>
              <span aria-hidden="true" className="truncate">{date ? new Date(date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"}) : "Choose date"}</span>
              <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-text-muted"/>
              <input className={picker} type="date" required min={day} max={today} value={date}
                onChange={e=>{setDate(e.target.value);setJustNow(false);}}/>
            </span>
          </label>
          <p className="mt-2 text-xs font-normal leading-relaxed text-text-muted">{havdalah ?
            "Even if you did Havdalah later, it stays on Saturday’s checklist." :
            "This stays on the original checklist."}</p>
        </div>}
        {date===today && <button type="button" aria-pressed={justNow} onClick={now}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand/10 text-sm font-semibold text-brand">
          <Clock className="h-4 w-4"/>Just finished</button>}
        <div className="grid min-w-0 grid-cols-2 gap-3">
          <label className="min-w-0">Finished at
            <span className={field}>
              <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-brand"/>
              <span aria-hidden="true" className={finish ? "truncate" : "truncate text-sm text-text-muted"}>{finish ? clock(new Date("2000-01-01T"+finish)) : "Set time"}</span>
              <input type="time" required className={picker} value={finish}
                onChange={e=>{setFinish(e.target.value);setJustNow(false);}}/>
            </span>
          </label>
          <label className="min-w-0">Duration
            <span className={field}>
              <input type="number" aria-label="Duration in minutes" inputMode="numeric" required min={1} max={1440}
                className="m-0 h-full w-14 min-w-0 max-w-full appearance-none border-0 bg-transparent p-0 text-right text-base outline-none [&::-webkit-inner-spin-button]:appearance-none"
                value={mins} onChange={e=>setMins(e.target.value)}/>
              <span aria-hidden="true" className="mr-3 text-sm font-normal text-text-muted">min</span>
            </span>
          </label>
        </div>
        <div role="status" className="text-xs font-normal leading-relaxed text-text-muted">
          {finish && !validEnd ? "Choose a finish time that has already passed." : !validDuration ? "Enter 1–1,440 minutes." : finish ?
            <span className="block rounded-2xl bg-brand/10 px-3 py-2 text-center text-sm font-semibold tabular-nums text-text">{toIsoDate(start)!==date ? dayName(toIsoDate(start))+" " : ""}{clock(start)} – {clock(end)} · {mins} min</span> :
            "Set a finish time to show this on your timeline."}
        </div>
      </div>
      <footer className="shrink-0 space-y-1 border-t border-line px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button type="submit" disabled={!validEnd||!validDuration} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand font-semibold text-onBrand disabled:opacity-40"><Check className="h-4 w-4"/>Save completion</button>
        <button type="button" disabled={!date||date<day||date>today} className="min-h-11 w-full text-sm font-semibold text-brand" onClick={()=>onSave({date})}>Done without a time</button>
      </footer>
    </form>
  </dialog>;
}
