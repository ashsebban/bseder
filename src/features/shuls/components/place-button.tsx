import { ChevronDown, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";

/** Where we're looking. Opens LocationSearch. */
export function PlaceButton({ label, onClick, className }: { label: string; onClick: () => void; className?: string }) {
  return (
    <button type="button" aria-label={`Near ${label}. Change place`} onClick={onClick} className={cn("flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", className)}>
      <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span><ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
  );
}
