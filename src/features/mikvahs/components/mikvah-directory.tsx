"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronDown, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fetchApi } from "@/lib/api-client";
import { LocationSearch } from "@/features/shuls/components/location-search";
import { distanceMiles } from "@/features/shuls/lib/prayer-detector";
import type { Mikvah } from "../content/mikvahs";
import { dial, type DirectoryDetails, type DirectoryMikvah } from "../lib/directory";
import { action, OwnMikvahs } from "./own-mikvahs";

export interface Place { lat: number; lng: number; label: string }
const FIRST = 8;

/** Women's mikvahs near a place, from mikvah.org. Our own list is what's left if they can't be reached. */
export function MikvahDirectory({ near, own }: { near: Place; own: Mikvah[] }) {
  // Kept in this page only, and forgotten when it closes.
  const [place, setPlace] = useState<Place & { gps?: boolean }>(near);
  const [choosing, setChoosing] = useState(false);
  const [locating, setLocating] = useState("");
  const [found, setFound] = useState<DirectoryMikvah[] | "loading" | "failed">("loading");
  const [all, setAll] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFound("loading"); setAll(false);
    fetchApi<{ mikvahs: DirectoryMikvah[] }>("/api/mikvahs", { method: "POST", body: JSON.stringify({ lat: place.lat, lng: place.lng }), signal: controller.signal })
      .then(answer => { if (!controller.signal.aborted) setFound(answer.mikvahs); })
      .catch(() => { if (!controller.signal.aborted) setFound("failed"); });
    return () => controller.abort();
  }, [place, attempt]);

  function useGps() {
    setLocating("Finding your location…");
    if (!navigator.geolocation) return setLocating("Your location isn’t available.");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPlace({ lat: coords.latitude, lng: coords.longitude, label: "Current location", gps: true }); setLocating(""); },
      () => setLocating("Your location isn’t available."), { timeout: 8000 });
  }

  const miles = (m: DirectoryMikvah) => distanceMiles(place.lat, place.lng, m.lat, m.lng);
  const sorted = Array.isArray(found) ? [...found].sort((a, b) => miles(a) - miles(b)) : [];
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setChoosing(true)} className="flex min-h-12 w-full items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2 text-left">
        <MapPin className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text">Near {place.label}</span>
        <span className="text-sm font-semibold text-brand">Change</span>
      </button>
      <LocationSearch open={choosing} onClose={() => setChoosing(false)} remember={false} currentLocationLabel={place.label} isUsingGps={!!place.gps}
        onSelectLocation={setPlace} onUseGps={useGps} savedLocation={near} />
      <p role="status" className="text-sm text-text-muted empty:hidden">{locating || (found === "loading" ? "Finding mikvahs…" : Array.isArray(found) && !found.length ? "No mikvahs found near here. Try another place." : "")}</p>

      {found === "failed" ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-4">
            <p className="min-w-0 flex-1 text-sm text-text">We couldn’t reach mikvah.org, so these are the Manhattan ones we keep ourselves.</p>
            <Button variant="secondary" size="sm" onClick={() => setAttempt(n => n + 1)}>Try again</Button>
          </div>
          <OwnMikvahs mikvahs={own} />
        </>
      ) : (
        <>
          {/* Their terms: this stays on every screen that shows their listings. */}
          <a href="https://www.mikvah.org" target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-1.5 text-sm text-text-muted">Powered by <strong className="text-base text-text">mikvah.org</strong></a>
          <ul className="space-y-3">
            {(all ? sorted : sorted.slice(0, FIRST)).map(m => <Listing key={m.id} mikvah={m} miles={miles(m)} own={own.find(o => distanceMiles(o.lat, o.lng, m.lat, m.lng) < 0.03)} />)}
          </ul>
          {!all && sorted.length > FIRST && <Button variant="secondary" className="w-full" onClick={() => setAll(true)}>Show {sorted.length - FIRST} more</Button>}
          <p className="text-center text-sm text-text-muted">Something wrong or out of date? <Link className="font-semibold text-brand" href="/contact">Tell us</Link> and we’ll pass it on to them.</p>
        </>
      )}
    </div>
  );
}

function Listing({ mikvah: m, miles, own }: { mikvah: DirectoryMikvah; miles: number; own?: Mikvah }) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<DirectoryDetails | "loading" | "failed">();
  const address = [m.address, m.place].filter(Boolean).join(", ");

  function load() {
    setDetails("loading");
    fetchApi<{ details: DirectoryDetails }>("/api/mikvahs/details", { method: "POST", body: JSON.stringify({ id: m.id }) })
      .then(answer => setDetails(answer.details)).catch(() => setDetails("failed"));
  }
  function toggle() {
    if (!open && (!details || details === "failed")) load();
    setOpen(!open);
  }
  const known = typeof details === "object" ? details : undefined;
  const facts: [string, string | undefined][] = known ? [
    ["Hours", own?.hours ?? known.schedule], ["Booking", own?.booking], ["Finding it", own?.finding], ["Cross street", own?.finding ? undefined : known.crossStreet],
    ["Good to know", known.notes], ["Access", known.access], ["Contact", known.contact], ["Rav", known.rav], ["Built as", known.built],
  ] : [];
  return (
    <li className="rounded-2xl border border-line bg-surface">
      <div className="relative flex items-start gap-3 p-4">
        <div className="min-w-0 flex-1">
          {/* The button covers the whole row, so a tap anywhere on it opens the details. */}
          <h2 className="text-base font-bold leading-snug text-text"><button type="button" aria-expanded={open} onClick={toggle} className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand">{m.name}</button></h2>
          <p className="mt-0.5 text-sm text-text-muted">{address}</p>
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-info">{miles < 0.1 ? "< 0.1" : miles.toFixed(miles < 10 ? 1 : 0)} mi</span>
        <ChevronDown className={cn("mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </div>
      {open && (
        <div className="space-y-3 border-t border-line px-4 pb-4 pt-3">
          {details === "loading" && <p role="status" className="text-sm text-text-muted">Getting the details…</p>}
          {details === "failed" && <p role="alert" className="text-sm text-text">The details didn’t load. <button type="button" className="min-h-11 font-semibold text-brand" onClick={load}>Try again</button></p>}
          {known && (
            <dl className="space-y-1 text-sm text-text">
              {facts.map(([label, words]) => words && <div key={label}><dt className="inline font-semibold">{label}: </dt><dd className="inline whitespace-pre-line break-words">{words}</dd></div>)}
              {!facts.some(([label, words]) => label === "Hours" && words) && <p className="text-text-muted">No hours listed. Contact the mikvah to ask, and to book.</p>}
            </dl>
          )}
          <div className="flex flex-wrap gap-2">
            {own?.bookingUrl && <a className={action} href={own.bookingUrl} target="_blank" rel="noreferrer"><CalendarCheck className="h-4 w-4" aria-hidden="true" />Reserve</a>}
            {known?.phones.map(p => <a key={p} className={action} href={dial(p, m.country)}><Phone className="h-4 w-4" aria-hidden="true" />{p}</a>)}
            {known?.email && <a className={action} href={`mailto:${known.email}`}><Mail className="h-4 w-4" aria-hidden="true" />Email</a>}
            <a className={action} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden="true" />Map</a>
            {known?.website && <a className={action} href={known.website} target="_blank" rel="noreferrer">Website</a>}
            {known?.page && <a className={action} href={known.page} target="_blank" rel="noreferrer">Photos and more</a>}
          </div>
          {own?.checkedOn && known && <p className="text-xs text-text-muted">Hours and booking are from their own website.</p>}
        </div>
      )}
    </li>
  );
}
