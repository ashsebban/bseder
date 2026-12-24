"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Clock, X, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { isScheduleTime, validateSchedule } from "@/features/calendar/lib/schedule-rules";

import { NearbyMinyanim, overlaps, type Busy, type SearchOrigin } from "./nearby-minyanim";
import type { Prayer } from "@/features/shuls/types/minyan";

type Option = { prayer?: Prayer; id: string; title: string; time?: string; duration?: number; location?: string; canRename: boolean; recurring: boolean };
type Props = {
  mode: "task" | "schedule";
  date: Date;
  defaultDuration: number;
  options: Option[];
  storageScope: string;
  /** Off for women: a davening goal just takes a time. */
  offerMinyanim?: boolean;
  origin?: SearchOrigin;
  busy?: Busy[];
  initialAssignmentId?: string;
  initialTaskTime?: string;
  onClose: () => void;
  onAdd: (title: string, time: string, duration: number) => void;
  onSchedule: (id: string, time: string, duration: number, title: string, venue?: string) => string | null;
  onUnschedule: (id: string) => void;
  onBackToAdd: () => void;
};

const fieldClass = "mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-line bg-white px-3 text-base font-normal text-text";

export function MobileCalendarActionSheet({ busy = [], storageScope, offerMinyanim = true, origin, mode, date, defaultDuration, options, initialAssignmentId, initialTaskTime, onClose, onAdd, onSchedule, onUnschedule, onBackToAdd }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const initial = options.find(a => a.id === initialAssignmentId) ?? options[0];
  const direct = mode === "schedule" && options.some(a => a.id === initialAssignmentId);
  const [assignmentId, setAssignmentId] = useState(initial?.id ?? "");
  const [title, setTitle] = useState(mode === "task" ? "" : initial?.title ?? "");
  const [time, setTime] = useState(mode === "task" ? initialTaskTime ?? "" : initial?.time ?? "");
  const [duration, setDuration] = useState(mode === "task" ? defaultDuration : initial?.duration ?? defaultDuration);
  const [venue, setVenue] = useState(mode === "schedule" ? initial?.location : undefined);
  const [error, setError] = useState("");
  const selected = options.find(a => a.id === assignmentId);
  const [browsing, setBrowsing] = useState(!initial?.time);
  const prayer = mode === "schedule" ? selected?.prayer : undefined;
  const durations = prayer === "shacharit" ? [30, 45, 60, 75, 90, 120]
    : prayer ? [10, 15, 20, 25, 30, 45] : (selected?.duration ?? defaultDuration) <= 10
    ? [5, 10, 15, 20, 30, 45] : [15, 30, 45, 60, 90, 120];
  const finding = !!prayer && offerMinyanim && browsing;
  const otherEvents = busy.filter(b => b.id !== assignmentId);
  const canRename = mode === "task" || !!selected?.canRename;
  const hasTime = isScheduleTime(time);
  const [h,m] = hasTime ? time.split(":").map(Number) : [0,0];
  const startLabel = hasTime ? new Date(2000,0,1,h,m).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}) : "Choose time";
  const end = h*60+m+duration;
  const validEnd = validateSchedule(time, duration) === null;
  const endLabel = hasTime && validEnd ? (end === 1440 ? "12:00 AM (next day)" : new Date(2000,0,1,Math.floor(end/60),end%60).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})) : null;
  const enabled = !!title.trim() && title.trim().length <= 200 && (mode === "task" ? !time || (hasTime && validEnd) : !!selected && hasTime && validEnd);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => { if (dialog.open) dialog.close(); document.body.style.overflow = overflow; };
  }, []);
  function select(id: string) {
    const opt = options.find(a => a.id === id);
    setBrowsing(!opt?.time);
    setVenue(opt?.location);
    setAssignmentId(id); setTitle(opt?.title ?? ""); setTime(opt?.time ?? ""); setDuration(opt?.duration ?? defaultDuration); setError("");
  }
  return (
    <dialog ref={ref} aria-labelledby="mobile-calendar-action-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} className="fixed inset-x-0 bottom-0 top-auto my-0 w-full max-w-lg mx-auto overflow-hidden rounded-t-3xl border-0 sm:rounded-2xl sm:my-auto bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/35">
      <form onSubmit={e=>{e.preventDefault();if(finding || !enabled)return;if(mode==="task")onAdd(title.trim(),time,duration);else setError(onSchedule(assignmentId,time,duration,title,venue)??"");}} className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
          <div><h2 id="mobile-calendar-action-title" className="text-lg font-bold">{mode==="task"?"New task":prayer?"Plan "+(selected?.title ?? ""):direct?(selected?.time?"Edit calendar item":"Plan "+title):"Schedule a task"}</h2><p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted"><CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden="true"/>{date.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}{finding && <span>· {duration} min</span>}</p></div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-text-muted"><X className="h-5 w-5"/></button>
        </header>
        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain px-4 py-3">
          {mode==="schedule"&&!direct&&options.length>0&&<label className="block text-xs font-semibold text-text-muted">Task<select className={fieldClass} value={assignmentId} onChange={e=>select(e.target.value)}>{options.map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select></label>}
          {mode==="task"||selected ? <>
            {finding && prayer ? (
              <NearbyMinyanim storageScope={storageScope} key={assignmentId} prayer={prayer} date={date} origin={origin}
                busy={otherEvents} duration={duration}
                onPick={(start, place) => { setTime(start); setVenue(place); setError(""); setBrowsing(false); }} />
            ) : <>
            {prayer && offerMinyanim && <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand/10 text-sm font-semibold text-brand" onClick={()=>{setBrowsing(true);setError("");}}><MapPin className="h-4 w-4"/>{venue ? "Change minyan" : "Find a minyan"}</button>}
            {(!prayer || canRename) && (direct||mode==="task"||canRename)&&<label className="block text-xs font-semibold text-text-muted">Title{canRename?<input className={fieldClass} required maxLength={200} value={title} onChange={e=>{setTitle(e.target.value);setError("");}} placeholder="Task name"/>:<span className="mt-1 block py-1 text-base font-semibold text-text">{title}</span>}{mode==="schedule"&&canRename&&selected?.recurring&&<span className="mt-1 block font-normal">Renaming changes the goal on all dates.</span>}{mode==="schedule"&&!canRename&&<span className="mt-1 block font-normal">Built-in goal title</span>}</label>}
            {mode==="schedule" && venue && <p className="rounded-xl border border-line p-3"><strong className="block break-words text-base text-text">{venue.split(" · ")[0]}</strong><span className="block break-words text-xs text-text-muted">{venue.split(" · ").slice(1).join(" · ")}</span></p>}
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-3">
              <label className="min-w-0 text-xs font-semibold text-text-muted">Start {mode==="task"&&"(optional)"}<span className="relative mt-1 flex min-h-11 w-full min-w-0 items-center justify-center rounded-lg border border-line bg-white px-2 focus-within:ring-2 focus-within:ring-brand/40"><span aria-hidden="true" className={cn("whitespace-nowrap text-center text-base font-normal leading-none",hasTime?"text-text":"text-text-muted")}>{startLabel}</span><input aria-label="Start time" type="time" value={time} required={mode==="schedule"} onChange={e=>{setVenue(undefined);setTime(e.target.value);setError("");}} className="absolute inset-0 block h-full w-full min-w-0 cursor-pointer opacity-0"/></span>{!time&&<span className="mt-1 block font-normal">{mode==="task"?"Leave blank for checklist":"Choose a start time"}</span>}{mode==="task"&&time&&<button type="button" onClick={()=>{setTime("");setError("");}} className="mt-1 min-h-8 text-xs font-semibold text-brand">Clear time</button>}</label>
              <label className="min-w-0 text-xs font-semibold text-text-muted">Duration (min)<input type="number" inputMode="numeric" min={5} max={1440} step={1} value={duration||""} onChange={e=>{setDuration(Number(e.target.value));setError("");}} className={fieldClass}/></label>
            </div>
            <div className="grid grid-cols-3 gap-1.5 min-[380px]:grid-cols-6">{durations.map(n=><button key={n} type="button" aria-pressed={duration===n} onClick={()=>{setDuration(n);setError("");}} className={cn("min-h-11 rounded-lg border px-0.5 text-xs font-semibold",duration===n?"border-brand bg-brand text-white":"border-line text-text-muted")}>{n}m</button>)}</div>
            {endLabel&&<p className="flex flex-wrap items-center gap-2 rounded-xl bg-brand/10 px-3 py-3 text-sm text-text-muted"><Clock className="h-4 w-4 text-brand"/><strong className="tabular-nums text-text">{startLabel} – {endLabel}</strong><span className="ml-auto">{duration} min</span></p>}
            {hasTime&&!validEnd&&<p className="text-xs font-medium text-red-600">Choose a valid duration ending within this day.</p>}
            {prayer && hasTime && overlaps(otherEvents,time,duration) && <p role="status" className="text-sm font-semibold text-text">Calendar conflict · Another event overlaps this time.</p>}
            </>}
          </>:<p className="py-4 text-sm text-text-muted">No incomplete tasks to schedule on this date.</p>}
          {error&&<p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        </div>
        <footer className="shrink-0 space-y-1 border-t border-line px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {finding ? <button type="button" className="min-h-11 w-full rounded-xl bg-brand/10 text-sm font-semibold text-brand"
            onClick={()=>{setBrowsing(false);setVenue(undefined);setError("");}}><Clock className="mr-2 inline h-4 w-4"/>Set my own time</button> : <>
          <button type="submit" disabled={!enabled} className="min-h-11 w-full rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-40">{mode==="task"?"Add task":selected?.time?"Save changes":"Add to schedule"}</button>
          {mode==="schedule"&&selected?.time?<button type="button" onClick={()=>onUnschedule(assignmentId)} className="min-h-11 w-full text-xs font-semibold text-text-muted">Remove time · keep task</button>:direct?<button type="button" onClick={onClose} className="min-h-11 w-full text-xs font-semibold text-brand">Cancel</button>:<button type="button" onClick={onBackToAdd} className="min-h-11 w-full text-xs font-semibold text-brand">Back to add options</button>}
          </>}
        </footer>
      </form>
    </dialog>
  );
}
