"use client";

import { CalendarCheck, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { distanceMiles } from "@/features/shuls/lib/prayer-detector";
import type { Mikvah } from "../content/mikvahs";
import type { Place } from "./mikvah-workspace";

export const action = "inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-brand hover:border-brand/40";
const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export const milesText = (miles: number) => miles < 0.1 ? "< 0.1 mi" : `${miles.toFixed(miles < 10 ? 1 : 0)} mi`;

/** The mikvahs we checked ourselves. How: docs/MIKVAHS.md. */
export function OwnMikvahs({ mikvahs, place }: { mikvahs: Mikvah[]; place: Place }) {
  // Worked out here: this place isn't sent anywhere.
  const miles = (m: Mikvah) => distanceMiles(place.lat, place.lng, m.lat, m.lng);
  const shown = [...mikvahs].sort((a, b) => miles(a) - miles(b));

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-muted">Only Manhattan for now. We check each one ourselves.</p>
      <ul className="space-y-3">
        {shown.map(m => (
          <li key={m.id} className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-base font-bold leading-snug text-text">{m.name}</h2>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-info">{milesText(miles(m))}</span>
            </div>
            <p className="mt-0.5 text-sm text-text-muted">{m.neighborhood} · {m.address}</p>
            {m.finding && <p className="mt-1 text-sm text-text">{m.finding}</p>}
            <dl className="mt-3 space-y-1 text-sm text-text">
              <div><dt className="inline font-semibold">Hours: </dt><dd className="inline">{m.hours}</dd></div>
              <div><dt className="inline font-semibold">Booking: </dt><dd className="inline">{m.booking}</dd></div>
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              {m.phone && <a className={action} href={`tel:+1${m.phone.replace(/\D/g, "")}`}><Phone className="h-4 w-4" aria-hidden="true" />{m.phone}</a>}
              {m.phone && m.canText && <a className={action} href={`sms:+1${m.phone.replace(/\D/g, "")}`}><MessageSquare className="h-4 w-4" aria-hidden="true" />Text</a>}
              {m.email && <a className={action} href={`mailto:${m.email}`}><Mail className="h-4 w-4" aria-hidden="true" />Email</a>}
              {m.bookingUrl && <a className={action} href={m.bookingUrl} target="_blank" rel="noreferrer"><CalendarCheck className="h-4 w-4" aria-hidden="true" />Reserve</a>}
              <a className={action} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.address)}`} target="_blank" rel="noreferrer"><MapPin className="h-4 w-4" aria-hidden="true" />Map</a>
              {m.website && <a className={action} href={m.website} target="_blank" rel="noreferrer">Website</a>}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-text-muted">
              {m.checkedOn ? `Taken from their website on ${day(m.checkedOn)}. ` : `Only admins see this one. ${m.missing} `}
              <a className="font-semibold text-brand underline-offset-2 hover:underline" href={m.source} target="_blank" rel="noreferrer">See the source</a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
