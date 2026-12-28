"use client";

import { useId, useState } from "react";
import { Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { formatMinutesAsTime } from "@/features/calendar/lib/time-format";
import { dayText } from "@/lib/date";
import { cn } from "@/lib/cn";
import { isScheduleTime, validateSchedule } from "@/features/calendar/lib/schedule-rules";

import { NearbyMinyanim, overlaps, type Busy, type SearchOrigin } from "./nearby-minyanim";
import type { Prayer } from "@/features/shuls/types/minyan";

type Option = { prayer?: Prayer; id: string; title: string; time?: string; duration?: number; location?: string; canRename: boolean; recurring: boolean; canRemove: boolean };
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
  /** Takes away the time and keeps it on the day's list. */
  onUnschedule: (id: string) => void;
  /** Takes it off the day. A one-off task is gone for good. */
  onRemove: (id: string) => void;
  timeFormat: "12h" | "24h";
  onBackToAdd: () => void;
};

const fieldClass = "mt-1 block min-h-11 w-full min-w-0 max-w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-text";

export function MobileCalendarActionSheet({ busy = [], storageScope, offerMinyanim = true, origin, mode, date, defaultDuration, options, initialAssignmentId, initialTaskTime, onClose, onAdd, onSchedule, onUnschedule, onRemove, timeFormat, onBackToAdd }: Props) {
  const formId = useId();
  const [confirming, setConfirming] = useState(false);
  const initial = options.find(a => a.id === initialAssignmentId);
  const assignmentId = initial?.id ?? "";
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
  const startLabel = hasTime ? formatMinutesAsTime(h*60+m,timeFormat) : "Choose time";
  const end = h*60+m+duration;
  const validEnd = validateSchedule(time, duration) === null;
  const endLabel = hasTime && validEnd ? formatMinutesAsTime(end,timeFormat) + (end === 1440 ? " (next day)" : "") : null;
  const enabled = !!title.trim() && title.trim().length <= 200 && (mode === "task" ? !time || (hasTime && validEnd) : !!selected && hasTime && validEnd);
  const heading = mode === "task" ? "New task" : prayer ? `Plan ${selected?.title ?? ""}` : selected?.time ? "Change time" : "Set a time";
  const footer = finding ? <Button variant="secondary" size="sm" className="w-full gap-2" onClick={() => { setBrowsing(false); setVenue(undefined); setError(""); }}><Clock className="h-4 w-4" aria-hidden="true" />Set my own time</Button> : (
    <div className="space-y-2">
      <Button type="submit" form={formId} className="w-full" disabled={!enabled}>{mode === "task" ? "Add task" : selected?.time ? "Save changes" : "Set time"}</Button>
      {mode === "task" ? <Button variant="ghost" size="sm" className="w-full" onClick={onBackToAdd}>Back</Button> : selected && (selected.time || selected.canRemove) && <>
        <div className="flex gap-2">
          {selected.time && <Button variant="secondary" size="sm" className="flex-1" onClick={() => onUnschedule(assignmentId)}>Remove time</Button>}
          {selected.canRemove && (selected.recurring
            ? <Button variant="secondary" size="sm" className="flex-1" onClick={() => onRemove(assignmentId)}>Skip this day</Button>
            : <Button variant="destructive" size="sm" className="flex-1" onClick={() => confirming ? onRemove(assignmentId) : setConfirming(true)}>{confirming ? "Yes, delete it" : "Delete task"}</Button>)}
        </div>
        {selected.time && <p className="text-center text-xs text-text-muted">Without a time, it stays in the day’s goals.</p>}
      </>}
    </div>
  );
  return (
    <ResponsiveDialog open onClose={onClose} title={heading} description={dayText(date) + (finding ? ` · ${duration} min` : "")} footer={footer} bodyClassName="overflow-y-auto overscroll-contain px-4 py-3">
      <form id={formId} className="space-y-3" onSubmit={e=>{e.preventDefault();if(finding || !enabled)return;if(mode==="task")onAdd(title.trim(),time,duration);else setError(onSchedule(assignmentId,time,duration,title,venue)??"");}}>
          {mode==="task"||selected ? <>
            {finding && prayer ? (
              <NearbyMinyanim storageScope={storageScope} key={assignmentId} prayer={prayer} date={date} origin={origin}
                busy={otherEvents} duration={duration}
                onPick={(start, place) => { setTime(start); setVenue(place); setError(""); setBrowsing(false); }} />
            ) : <>
            {prayer && offerMinyanim && <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand/10 text-sm font-semibold text-brand" onClick={()=>{setBrowsing(true);setError("");}}><MapPin className="h-4 w-4"/>{venue ? "Change minyan" : "Find a minyan"}</button>}
            {(!prayer || canRename) && <label className="block text-xs font-semibold text-text-muted">Title{canRename?<input className={fieldClass} required maxLength={200} value={title} onChange={e=>{setTitle(e.target.value);setError("");}} placeholder="Task name"/>:<span className="mt-1 block py-1 text-base font-semibold text-text">{title}</span>}{mode==="schedule"&&canRename&&selected?.recurring&&<span className="mt-1 block font-normal">Renaming changes the goal on all dates.</span>}{mode==="schedule"&&!canRename&&<span className="mt-1 block font-normal">Built-in goal title</span>}</label>}
            {mode==="schedule" && venue && <p className="rounded-2xl border border-line p-3"><strong className="block break-words text-base text-text">{venue.split(" · ")[0]}</strong><span className="block break-words text-xs text-text-muted">{venue.split(" · ").slice(1).join(" · ")}</span></p>}
            <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-3">
              <label className="min-w-0 text-xs font-semibold text-text-muted">Start {mode==="task"&&"(optional)"}<span className="relative mt-1 flex min-h-11 w-full min-w-0 items-center justify-center rounded-lg border border-line bg-surface px-2 focus-within:ring-2 focus-within:ring-brand/40"><span aria-hidden="true" className={cn("whitespace-nowrap text-center text-base font-normal leading-none",hasTime?"text-text":"text-text-muted")}>{startLabel}</span><input aria-label="Start time" type="time" value={time} required={mode==="schedule"} onChange={e=>{setVenue(undefined);setTime(e.target.value);setError("");}} className="absolute inset-0 block h-full w-full min-w-0 cursor-pointer opacity-0"/></span>{!time&&<span className="mt-1 block font-normal">{mode==="task"?"Leave blank for checklist":"Choose a start time"}</span>}{mode==="task"&&time&&<button type="button" onClick={()=>{setTime("");setError("");}} className="mt-1 min-h-8 text-xs font-semibold text-brand">Clear time</button>}</label>
              <label className="min-w-0 text-xs font-semibold text-text-muted">Duration (min)<input type="number" inputMode="numeric" min={5} max={1440} step={1} value={duration||""} onChange={e=>{setDuration(Number(e.target.value));setError("");}} className={fieldClass}/></label>
            </div>
            <div className="grid grid-cols-3 gap-1.5 min-[380px]:grid-cols-6">{durations.map(n=><button key={n} type="button" aria-pressed={duration===n} onClick={()=>{setDuration(n);setError("");}} className={cn("min-h-11 rounded-lg border px-0.5 text-xs font-semibold",duration===n?"border-brand bg-brand text-onBrand":"border-line text-text-muted")}>{n}m</button>)}</div>
            {endLabel&&<p className="flex flex-wrap items-center gap-2 rounded-2xl bg-info/10 px-3 py-3 text-sm text-text-muted"><Clock className="h-4 w-4 text-info"/><strong className="tabular-nums text-text">{startLabel} – {endLabel}</strong><span className="ml-auto">{duration} min</span></p>}
            {hasTime&&!validEnd&&<p className="text-xs font-medium text-destructive">Choose a valid duration ending within this day.</p>}
            {prayer && hasTime && overlaps(otherEvents,time,duration) && <p role="status" className="text-sm font-semibold text-text">Calendar conflict · Another event overlaps this time.</p>}
            </>}
          </>:<p className="py-4 text-sm text-text-muted">This item isn’t on this day anymore.</p>}
          {error&&<p role="alert" className="rounded-lg bg-destructive-soft p-2 text-sm text-destructive">{error}</p>}
      </form>
    </ResponsiveDialog>
  );
}
