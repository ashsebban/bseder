import { Camera, Globe, Mail, MapPin, MessageSquare, Phone } from "lucide-react";
import { IconLinks } from "@/components/ui/icon-links";
import { milesText } from "@/lib/distance";
import { estimateDriveMinutes } from "@/features/shuls/lib/drive-estimate";

export const awayText = (miles: number) => `${milesText(miles)}${miles <= 100 ? ` · about ${estimateDriveMinutes(miles)} min drive` : ""}`;

interface Props { phones: { number: string; href: string }[]; text?: string; address: string; email?: string; website?: string; photos?: string; bookingUrl?: string }
/** Calling comes first, because that is how most appointments are made. The rest is one small row. */
export function MikvahActions({ phones, text, address, email, website, photos, bookingUrl }: Props) {
  const big = "flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line px-3 text-sm font-semibold text-brand hover:border-brand/40";
  return (
    <div className="space-y-2">
      {(phones.length > 0 || bookingUrl) && <div className="flex flex-wrap gap-2">
        {bookingUrl && <a className={big} href={bookingUrl} target="_blank" rel="noreferrer">Reserve online</a>}
        {phones.map(p => <a key={p.href} className={big} href={p.href}><Phone className="h-4 w-4" aria-hidden="true" />{p.number}</a>)}
      </div>}
      <IconLinks links={[
        { label: "Text", icon: MessageSquare, href: text },
        { label: "Email", icon: Mail, href: email && `mailto:${email}` },
        { label: "Map", icon: MapPin, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, outside: true },
        { label: "Website", icon: Globe, href: website, outside: true },
        { label: "Photos", icon: Camera, href: photos, outside: true },
      ]} />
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
