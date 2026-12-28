"use client";

import { distanceMiles } from "@/features/shuls/lib/prayer-detector";
import type { Mikvah } from "../content/mikvahs";
import { AddAppointment } from "./add-appointment";
import { awayText, MikvahActions, MikvahFacts } from "./mikvah-actions";
import type { Place } from "./mikvah-workspace";

const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

/** The mikvahs we checked ourselves. How: docs/MIKVAHS.md. */
export function OwnMikvahs({ mikvahs, place }: { mikvahs: Mikvah[]; place: Place }) {
  // Worked out here: this place isn't sent anywhere.
  const miles = (m: Mikvah) => distanceMiles(place.lat, place.lng, m.lat, m.lng);
  const shown = [...mikvahs].sort((a, b) => miles(a) - miles(b));

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-muted">Only Manhattan for now. We check each one ourselves.</p>
      <ul className="space-y-3">
        {shown.map(m => {
          const number = m.phone?.replace(/\D/g, "");
          return (
            <li key={m.id} className="space-y-4 rounded-2xl border border-line bg-surface p-4">
              <div>
                <h2 className="text-base font-bold leading-snug text-text">{m.name}</h2>
                <p className="mt-0.5 text-sm font-semibold tabular-nums text-info">{awayText(miles(m))}</p>
                <p className="mt-0.5 text-sm text-text-muted">{m.neighborhood} · {m.address}</p>
              </div>
              <MikvahFacts facts={[["Hours", m.hours], ["Booking", m.booking], ["Finding it", m.finding]]} />
              <MikvahActions phones={m.phone ? [{ number: m.phone, href: `tel:+1${number}` }] : []} text={m.canText && number ? `sms:+1${number}` : undefined} address={m.address} email={m.email} website={m.website} bookingUrl={m.bookingUrl} />
              <AddAppointment name={m.name} address={m.address} miles={miles(m)} startsPrivate={m.for === "women"} />
              <p className="text-xs leading-relaxed text-text-muted">
                {m.checkedOn ? `Taken from their website on ${day(m.checkedOn)}. ` : `Only admins see this one. ${m.missing} `}
                <a className="font-semibold text-brand underline-offset-2 hover:underline" href={m.source} target="_blank" rel="noreferrer">See the source</a>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
