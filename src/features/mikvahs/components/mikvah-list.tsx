"use client";

import { useState } from "react";
import { CalendarCheck, LocateFixed, MapPin, MessageSquare, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { distanceMiles } from "@/features/shuls/lib/prayer-detector";
import type { Mikvah, MikvahFor } from "../content/mikvahs";

const LABELS: Record<MikvahFor, string> = { women: "Women", men: "Men", keilim: "Keilim" };
const action = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-brand hover:border-brand/40";
const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export function MikvahList({ mikvahs }: { mikvahs: Mikvah[] }) {
  const kinds = (Object.keys(LABELS) as MikvahFor[]).filter(k => mikvahs.some(m => m.for === k));
  const [kind, setKind] = useState<MikvahFor | undefined>(kinds[0]);
  // Kept in this page only: never sent to our server or saved.
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [status, setStatus] = useState("");

  function locate() {
    setStatus("Finding your location…");
    if (!navigator.geolocation) return setStatus("Your location isn’t available.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setHere({ lat: coords.latitude, lng: coords.longitude }); setStatus(""); },
      () => setStatus("Your location isn’t available."), { timeout: 8000 });
  }
  const miles = (m: Mikvah) => here ? distanceMiles(here.lat, here.lng, m.lat, m.lng) : 0;
  const shown = mikvahs.filter(m => m.for === kind);
  if (here) shown.sort((a, b) => miles(a) - miles(b));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {kinds.length > 1 ? (
          <div role="group" aria-label="Show" className="flex gap-1 rounded-xl border border-line bg-white p-1">
            {kinds.map(k => (
              <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)}
                className={cn("min-h-11 rounded-lg px-4 text-sm font-semibold", k === kind ? "bg-brand text-white" : "text-text-muted hover:text-text")}>{LABELS[k]}</button>
            ))}
          </div>
        ) : <span />}
        {!here && <Button variant="secondary" size="sm" className="gap-1.5" onClick={locate}><LocateFixed className="h-4 w-4" aria-hidden="true" />Nearest first</Button>}
      </div>
      <p role="status" className="text-sm text-text-muted empty:hidden">{status}</p>

      <ul className="space-y-3">
        {shown.map(m => (
          <li key={m.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold leading-snug text-text">{m.name}</h2>
              {here && <span className="shrink-0 text-sm tabular-nums text-text-muted">{miles(m).toFixed(1)} mi</span>}
            </div>
            <p className="mt-0.5 text-sm text-text-muted">{m.neighborhood} · {m.address}</p>
            {m.finding && <p className="mt-1 text-sm text-text">{m.finding}</p>}
            <dl className="mt-3 space-y-1 text-sm text-text">
              <div><dt className="inline font-semibold">Hours: </dt><dd className="inline">{m.hours}</dd></div>
              <div><dt className="inline font-semibold">Booking: </dt><dd className="inline">{m.booking}</dd></div>
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              <a className={action} href={`tel:+1${m.phone.replace(/\D/g, "")}`}><Phone className="h-4 w-4" aria-hidden="true" />{m.phone}</a>
              {m.canText && <a className={action} href={`sms:+1${m.phone.replace(/\D/g, "")}`}><MessageSquare className="h-4 w-4" aria-hidden="true" />Text</a>}
              {m.bookingUrl && <a className={action} href={m.bookingUrl} target="_blank" rel="noreferrer"><CalendarCheck className="h-4 w-4" aria-hidden="true" />Reserve</a>}
              <a className={action} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.address)}`} target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden="true" />Map</a>
              {m.website && <a className={action} href={m.website} target="_blank" rel="noreferrer">Website</a>}
            </div>
            {m.confirmedOn ? (
              <p className="mt-3 text-xs text-text-muted">Confirmed by phone {day(m.confirmedOn)}. Hours can change, so call before you go.</p>
            ) : (
              <div className="mt-3 rounded-xl border border-line bg-canvas p-3 text-sm text-text">
                <p className="font-semibold">Not confirmed. Only admins see this one.</p>
                <p className="mt-1">Ask on the call:</p>
                <ul className="ms-5 list-disc">{m.ask.map(q => <li key={q}>{q}</li>)}</ul>
                <a className="inline-flex min-h-11 items-center font-semibold text-brand" href={m.source} target="_blank" rel="noreferrer">Where this came from</a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
