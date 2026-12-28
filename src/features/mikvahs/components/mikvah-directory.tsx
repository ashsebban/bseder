"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { fetchApi } from "@/lib/api-client";
import { distanceMiles } from "@/features/shuls/lib/prayer-detector";
import type { Mikvah } from "../content/mikvahs";
import { dial, type DirectoryDetails, type DirectoryMikvah } from "../lib/directory";
import type { Place } from "./mikvah-workspace";
import { AddAppointment } from "./add-appointment";
import { awayText, MikvahActions, MikvahFacts } from "./mikvah-actions";
import { OwnMikvahs } from "./own-mikvahs";

const FIRST = 8;

/** Women's mikvahs near a place, from mikvah.org. Our own list is what's left if they can't be reached. */
export function MikvahDirectory({ place, own }: { place: Place; own: Mikvah[] }) {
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

  const miles = (m: DirectoryMikvah) => distanceMiles(place.lat, place.lng, m.lat, m.lng);
  const sorted = Array.isArray(found) ? [...found].sort((a, b) => miles(a) - miles(b)) : [];
  return (
    <div className="space-y-3">
      <p role="status" className="text-sm text-text-muted empty:hidden">{found === "loading" ? "Finding mikvahs…" : Array.isArray(found) && !found.length ? "No mikvahs found near here. Try another place." : ""}</p>

      {found === "failed" ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-4">
            <p className="min-w-0 flex-1 text-sm text-text">We couldn’t reach mikvah.org, so this is our own short list.</p>
            <Button variant="secondary" size="sm" onClick={() => setAttempt(n => n + 1)}>Try again</Button>
          </div>
          <OwnMikvahs mikvahs={own} place={place} />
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
          <p className="mt-0.5 text-sm font-semibold tabular-nums text-info">{awayText(miles)}</p>
          <p className="mt-0.5 text-sm text-text-muted">{address}</p>
        </div>
        <ChevronDown className={cn("mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-transform", open && "rotate-180")} aria-hidden="true" />
      </div>
      {open && (
        <div className="space-y-4 border-t border-line p-4">
          {details === "loading" && <p role="status" className="text-sm text-text-muted">Getting the details…</p>}
          {details === "failed" && <p role="alert" className="text-sm text-text">The details didn’t load. <button type="button" className="min-h-11 font-semibold text-brand" onClick={load}>Try again</button></p>}
          {known && <MikvahFacts facts={facts} />}
          {known && !facts.some(([label, words]) => label === "Hours" && words) && <p className="text-sm text-text-muted">No hours listed. Call to ask, and to book.</p>}
          <MikvahActions phones={(known?.phones ?? []).map(number => ({ number, href: dial(number, m.country) }))} address={address} email={known?.email} website={known?.website} photos={known?.page} bookingUrl={own?.bookingUrl} />
          <AddAppointment name={m.name} address={address} miles={miles} startsPrivate />
          {own?.checkedOn && known && <p className="text-xs text-text-muted">Hours and booking are from their own website.</p>}
        </div>
      )}
    </li>
  );
}
