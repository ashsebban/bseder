"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarPlus, Car, ExternalLink, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SegmentedTabs } from "@/components/ui/tabs";
import { formatClockTime } from "@/features/calendar/lib/time-format";
import { validateSchedule } from "@/features/calendar/lib/schedule-rules";
import { estimateDriveMinutes } from "@/features/shuls/lib/drive-estimate";
import { toIsoDate } from "@/lib/date";
import { milesText } from "./mikvah-actions";
import { directionsUrl, leaveAt, stepDrive, type Appointment } from "../lib/appointment";

interface Calendar { ready: boolean; timeFormat: "12h" | "24h"; from: string; /** Left out when it is where she is now. */ start?: { lat: number; lng: number }; add: (appointment: Appointment) => string }
/** Saves to this person's calendar. Set by the page, which keeps the calendar in sync. */
export const CalendarContext = createContext<Calendar | null>(null);

const field = "mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface px-3 text-base text-text";
const step = "flex h-11 w-11 items-center justify-center rounded-full border border-line-strong bg-surface text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
const LENGTHS = [15, 30, 45, 60, 90, 120];

export function AddAppointment({ name, address, miles, startsPrivate }: { name: string; address: string; miles: number; startsPrivate: boolean }) {
  const calendar = useContext(CalendarContext);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<{ id: string; date: string } | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [minutes, setMinutes] = useState(startsPrivate ? 60 : 30);
  const [isPrivate, setPrivate] = useState(startsPrivate);
  // Hers once she changes it, such as after looking in Google Maps.
  const [ownDrive, setOwnDrive] = useState<number>();
  const drive = ownDrive ?? estimateDriveMinutes(miles);
  const canDrive = miles <= 100;
  const [withDrive, setWithDrive] = useState(true);
  // Men’s and keilim mikvahs mostly don’t take appointments.
  const label = startsPrivate ? "Add my appointment" : "Add to my calendar";
  if (!calendar) return null;

  const problem = time && date ? validateSchedule(time, minutes) : null;
  const leave = time && canDrive ? leaveAt(time, drive) : undefined;
  function start() { setDate(toIsoDate(new Date())); setTime(""); setOwnDrive(undefined); setAdded(null); setOpen(true); }
  function save() {
    if (!calendar || !date || !time || problem) return;
    setAdded({ date, id: calendar.add({ name, address, date, time, minutes, isPrivate, driveMinutes: withDrive && leave ? drive : undefined, distance: milesText(miles) }) });
  }
  return (
    <>
      <Button className="w-full gap-2" disabled={!calendar.ready} onClick={start}><CalendarPlus className="h-4 w-4" aria-hidden="true" />{label}</Button>
      <ResponsiveDialog open={open} onClose={() => setOpen(false)} title={added ? "Added to your calendar" : label} description={added ? undefined : name}
        footer={added ? <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Done</Button>
          <Link href={`/planner?view=day&date=${added.date}&focus=${added.id}`} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 text-sm font-semibold text-onBrand">See it</Link>
        </div> : <Button className="w-full" disabled={!date || !time || !!problem} onClick={save}>Add to calendar</Button>}>
        {added ? (
          <p role="status" className="flex items-center gap-3 text-sm text-text"><CalendarCheck className="h-6 w-6 shrink-0 text-success" aria-hidden="true" />
            <span>{new Date(added.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} at {formatClockTime(time, calendar.timeFormat)}{withDrive && leave ? `. Leave by ${formatClockTime(leave, calendar.timeFormat)}` : ""}.</span></p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0 text-sm font-medium text-text">Day<input type="date" className={field} value={date} min={toIsoDate(new Date())} onChange={e => setDate(e.target.value)} /></label>
              <label className="min-w-0 text-sm font-medium text-text">Time<input type="time" className={field} value={time} onChange={e => setTime(e.target.value)} /></label>
            </div>
            <label className="flex items-center justify-between gap-3 text-sm font-medium text-text">How long
              <Select className="w-36" value={minutes} onChange={e => setMinutes(Number(e.target.value))}>{LENGTHS.map(n => <option key={n} value={n}>{n < 60 ? `${n} min` : n === 60 ? "1 hour" : `${n / 60} hours`}</option>)}</Select>
            </label>
            {canDrive && <div className="rounded-2xl bg-info-soft px-3 py-2 text-sm">
              <div className="flex min-h-11 items-center gap-3">
                <Car className="h-5 w-5 shrink-0 text-info" aria-hidden="true" />
                <p id="block-drive" className="min-w-0 flex-1 font-medium text-text">{withDrive && leave ? `Leave by ${formatClockTime(leave, calendar.timeFormat)}` : "Block off the drive"}</p>
                <Switch aria-labelledby="block-drive" checked={withDrive} onCheckedChange={setWithDrive} />
              </div>
              {withDrive && <>
                <div className="flex items-center justify-between gap-2">
                  <a href={directionsUrl(address, calendar.start)} target="_blank" rel="noreferrer" className="flex min-h-11 min-w-0 items-center gap-1.5 font-semibold text-brand">Check in Google Maps<ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" /></a>
                  <div role="group" aria-label="Drive time" className="flex shrink-0 items-center">
                    <button type="button" aria-label="Shorter drive" className={step} onClick={() => setOwnDrive(stepDrive(drive, false))}><Minus className="h-4 w-4" aria-hidden="true" /></button>
                    <span role="status" className="min-w-14 text-center font-semibold tabular-nums text-text">{drive} min</span>
                    <button type="button" aria-label="Longer drive" className={step} onClick={() => setOwnDrive(stepDrive(drive, true))}><Plus className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                </div>
                <p className="pb-1 text-xs text-text-muted">{milesText(miles)} from {calendar.from}. {ownDrive ? "Using your drive time." : "Our guess, without traffic."}</p>
              </>}
            </div>}
            <div className="space-y-2">
              <p className="text-sm font-medium text-text">On my calendar it says</p>
              <SegmentedTabs className="w-full [&>button]:flex-1" value={isPrivate ? "private" : "full"} onValueChange={v => setPrivate(v === "private")} options={[{ value: "private", label: "Appointment" }, { value: "full", label: "Mikvah" }]} />
              <p className="text-sm text-text-muted">{isPrivate ? "No name or address, in case someone else sees your calendar." : "Shows the mikvah’s name and address. If you copy plans to Google, they show there too."}</p>
            </div>
            {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
          </div>
        )}
      </ResponsiveDialog>
    </>
  );
}
