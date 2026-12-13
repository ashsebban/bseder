"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Target, X } from "lucide-react";

type Props = {
  mode: "task" | "schedule";
  date: Date;
  defaultDuration: number;
  options: { id: string; title: string; time?: string; duration?: number }[];
  initialAssignmentId?: string;
  onClose: () => void;
  onAdd: (title: string, time: string) => void;
  onSchedule: (id: string, time: string, duration: number) => string | null;
  onUnschedule: (id: string) => void;
  onPlanGoal: () => void;
};

export function MobileCalendarActionSheet({ mode, date, defaultDuration, options, initialAssignmentId, onClose, onAdd, onSchedule, onUnschedule, onPlanGoal }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");
  const initialOption = options.find(a => a.id === initialAssignmentId) ?? options[0];
  const [assignmentId, setAssignmentId] = useState(initialOption?.id ?? "");
  const [time, setTime] = useState(mode === "schedule" ? initialOption?.time ?? "" : "");
  const [duration, setDuration] = useState(initialOption?.duration ?? defaultDuration);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => { if (dialog.open) dialog.close(); document.body.style.overflow = overflow; };
  }, []);
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
  const enabled = mode === "task" ? !!title.trim() && (!time || validTime) : options.some(a => a.id === assignmentId) && validTime && Number.isInteger(duration) && duration >= 5 && duration <= 1440;
  return (
    <dialog ref={ref} aria-labelledby="mobile-calendar-action-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) onClose(); }} className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden rounded-t-3xl border-0 bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/35">
      <form onSubmit={e => { e.preventDefault(); if (!enabled) return; if (mode === "task") onAdd(title.trim(), time); else setError(onSchedule(assignmentId, time, duration) ?? ""); }} className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div><h2 id="mobile-calendar-action-title" className="text-xl font-bold">{mode === "task" ? "Add a task" : "Edit schedule"}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-text-muted"><CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" />{date.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})}</p></div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-text-muted"><X className="h-5 w-5" /></button>
        </div>
        <div className="min-h-0 space-y-3 overflow-y-auto px-4 py-3">
          {mode === "task" ? <label className="block text-sm font-semibold">Task name<input required maxLength={200} value={title} onChange={e => setTitle(e.target.value)} placeholder="What do you need to do?" className="mt-2 block min-h-12 w-full rounded-xl border border-line px-3 text-base font-normal" /></label> :
            options.length ? <label className="block text-sm font-semibold">Choose a checklist item<select value={assignmentId} onChange={e => { setAssignmentId(e.target.value); setTime(options.find(a=>a.id===e.target.value)?.time ?? ""); setDuration(options.find(a=>a.id===e.target.value)?.duration ?? defaultDuration); setError(""); }} className="mt-2 block min-h-12 w-full rounded-xl border border-line bg-white px-3 text-base font-normal">{options.map(a=><option key={a.id} value={a.id}>{a.title}{a.time ? " ("+a.time+")" : ""}</option>)}</select></label> : <p className="text-sm text-text-muted">No incomplete tasks or goals to schedule on this date. Add one first.</p>}
          {(mode === "task" || options.length > 0) && <label className="block text-sm font-semibold">Start time {mode === "task" && <span className="font-normal text-text-muted">(optional)</span>}<span className="relative mt-1.5 block">{!time && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-normal text-text-muted">Choose time</span>}<input aria-label="Start time" type="time" value={time} required={mode === "schedule"} onChange={e => { setTime(e.target.value); setError(""); }} className={"block min-h-11 w-full max-w-full min-w-0 appearance-none rounded-xl border border-line bg-white px-3 text-base font-normal" + (!time ? " text-transparent" : "")} /></span><span className="mt-1 block text-xs font-normal text-text-muted">{mode === "task" ? "Leave blank for a checklist-only task. Default duration: "+defaultDuration+" min." : "Choose a time within the goal’s allowed window."}</span></label>}
          {mode === "schedule" && options.length > 0 && <div>
            <label className="block text-sm font-semibold">Duration (minutes)<input type="number" inputMode="numeric" min={5} max={1440} step={1} value={duration || ""} onChange={e => { setDuration(Number(e.target.value)); setError(""); }} className="mt-1.5 block min-h-11 w-full rounded-xl border border-line px-3 text-base font-normal" /></label>
            <div className="mt-2 flex flex-wrap gap-1.5">{[15,30,45,60,90,120].map(m => <button key={m} type="button" aria-pressed={duration===m} onClick={() => {setDuration(m);setError("");}} className={"min-h-10 rounded-lg border px-2.5 text-xs font-semibold " + (duration===m ? "border-brand bg-brand-soft text-brand" : "border-line text-text-muted")}>{m}m</button>)}</div>
          </div>}
          {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        </div>
        <div className="shrink-0 space-y-2 border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="submit" disabled={!enabled} className="min-h-12 w-full rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-40">{mode === "task" ? "Add task" : "Save time"}</button>
          {mode === "schedule" && options.find(a=>a.id===assignmentId)?.time && <button type="button" onClick={() => onUnschedule(assignmentId)} className="min-h-11 w-full text-sm font-semibold text-text-muted">Remove time (keep task)</button>}
          <button type="button" onClick={onPlanGoal} className="flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-brand"><Target className="h-4 w-4" aria-hidden="true"/>Plan an existing goal instead</button>
        </div>
      </form>
    </dialog>
  );
}
