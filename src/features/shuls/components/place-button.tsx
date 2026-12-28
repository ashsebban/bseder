import Link from "next/link";
import { ChevronDown, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";

/** Where we're looking. Opens LocationSearch, or goes to Settings where the place is the same everywhere. */
export function PlaceButton({ label, onClick, href, className }: { label: string; onClick?: () => void; href?: string; className?: string }) {
  const look = cn("flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", className);
  const inside = <><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span>{!href && <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />}</>;
  return href ? <Link href={href} aria-label={`Near ${label}. Change place`} className={look}>{inside}</Link>
    : <button type="button" aria-label={`Near ${label}. Change place`} onClick={onClick} className={look}>{inside}</button>;
}
