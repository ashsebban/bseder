"use client";

import { useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { PageBar } from "@/components/ui/page-bar";
import { SegmentedTabs } from "@/components/ui/tabs";
import { LocationSearch } from "@/features/shuls/components/location-search";
import type { Mikvah, MikvahFor } from "../content/mikvahs";
import { useGoalsSync } from "@/features/goals/hooks/use-goals-sync";
import { addAppointment } from "../lib/appointment";
import { CalendarContext } from "./add-appointment";
import { MikvahDirectory } from "./mikvah-directory";
import { OwnMikvahs } from "./own-mikvahs";

export interface Place { lat: number; lng: number; label: string }
const LABELS: Record<MikvahFor, string> = { women: "Women", men: "Men", keilim: "Keilim" };

interface Props {
  /** What this person may see, their own kind first. */
  mikvahs: Mikvah[];
  kinds: MikvahFor[];
  near: Place;
  /** Women's mikvahs come from mikvah.org. Men's and keilim are always our own list. */
  directory: boolean;
  userId: string;
  timeFormat: "12h" | "24h";
}
export function MikvahWorkspace({ mikvahs, kinds, near, directory, userId, timeFormat }: Props) {
  const calendar = useGoalsSync(userId);
  const [kind, setKind] = useState<MikvahFor | undefined>(kinds[0]);
  // Kept in this page only, and forgotten when it closes.
  const [place, setPlace] = useState<Place & { gps?: boolean }>(near);
  const [choosing, setChoosing] = useState(false);
  const [locating, setLocating] = useState("");

  function locate() {
    setLocating("Finding your location…");
    if (!navigator.geolocation) return setLocating("Your location isn’t available. You can type a place instead.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPlace({ lat: coords.latitude, lng: coords.longitude, label: "Current location", gps: true }); setLocating(""); },
      () => setLocating("Your location isn’t available. You can type a place instead."), { timeout: 8000 });
  }
  const own = mikvahs.filter(m => m.for === kind);
  return (
    <CalendarContext.Provider value={{ ready: calendar.storageLoaded, timeFormat, from: place.gps ? "where you are" : place.label, start: place.gps ? undefined : { lat: place.lat, lng: place.lng }, add: appointment => {
      const next = addAppointment(calendar.goals, calendar.dayAssignments, appointment);
      calendar.setGoals(next.goals); calendar.setDayAssignments(next.assignments);
      return next.id;
    } }}>
      <PageBar className="-mx-4 px-4 py-1.5 md:mx-0 md:p-0">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-text md:text-2xl">Mikvahs</h1>
          <button type="button" aria-label={`Near ${place.label}. Change place`} onClick={() => setChoosing(true)} className="flex min-h-11 min-w-0 items-center gap-1.5 text-sm font-semibold text-brand">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{place.label}</span><ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </PageBar>
      <p className="text-sm text-text-muted">Times can change, so check with the mikvah before you go. We only save what you add to your calendar.</p>
      <LocationSearch open={choosing} onClose={() => setChoosing(false)} remember={false} currentLocationLabel={place.label} isUsingGps={!!place.gps}
        onSelectLocation={next => { setPlace(next); setLocating(""); }} onUseGps={locate} savedLocation={near} />
      <p role="status" className="text-sm text-text-muted empty:hidden">{locating}</p>
      {kinds.length > 1 && kind && <SegmentedTabs className="w-full [&>button]:flex-1" value={kind} onValueChange={setKind} options={kinds.map(k => ({ value: k, label: LABELS[k] }))} />}
      {directory && kind === "women" ? <MikvahDirectory place={place} own={own} /> : kind && <OwnMikvahs mikvahs={own} place={place} />}
    </CalendarContext.Provider>
  );
}
