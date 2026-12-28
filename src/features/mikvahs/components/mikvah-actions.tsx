import { Camera, Globe, Mail, MapPin, MessageSquare, Phone, type LucideIcon } from "lucide-react";
import { estimateDriveMinutes } from "@/features/shuls/lib/drive-estimate";

export const milesText = (miles: number) => `${miles < 0.1 ? "< 0.1" : miles.toFixed(miles < 10 ? 1 : 0)} mi`;
export const awayText = (miles: number) => `${milesText(miles)}${miles <= 100 ? ` · about ${estimateDriveMinutes(miles)} min drive` : ""}`;

interface Props { phones: { number: string; href: string }[]; text?: string; address: string; email?: string; website?: string; photos?: string; bookingUrl?: string }
/** Calling comes first, because that is how most appointments are made. The rest is one small row. */
export function MikvahActions({ phones, text, address, email, website, photos, bookingUrl }: Props) {
  const more: [string, LucideIcon, string | undefined, boolean?][] = [
    ["Text", MessageSquare, text], ["Email", Mail, email && `mailto:${email}`],
    ["Map", MapPin, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, true], ["Website", Globe, website, true], ["Photos", Camera, photos, true],
  ];
  const big = "flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line px-3 text-sm font-semibold text-brand hover:border-brand/40";
  return (
    <div className="space-y-2">
      {(phones.length > 0 || bookingUrl) && <div className="flex flex-wrap gap-2">
        {bookingUrl && <a className={big} href={bookingUrl} target="_blank" rel="noreferrer">Reserve online</a>}
        {phones.map(p => <a key={p.href} className={big} href={p.href}><Phone className="h-4 w-4" aria-hidden="true" />{p.number}</a>)}
      </div>}
      <div className="flex">
        {more.map(([label, Icon, href, outside]) => href && (
          <a key={label} href={href} {...(outside ? { target: "_blank", rel: "noreferrer" } : {})} className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs font-semibold text-brand hover:bg-brand-soft">
            <Icon className="h-5 w-5" aria-hidden="true" />{label}
          </a>
        ))}
      </div>
    </div>
  );
}

export function MikvahFacts({ facts }: { facts: [string, string | undefined][] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
      {facts.map(([label, words]) => words && <div key={label} className="contents"><dt className="text-text-muted">{label}</dt><dd className="whitespace-pre-line break-words text-text">{words}</dd></div>)}
    </dl>
  );
}
