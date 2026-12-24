import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { GoogleEvent } from "../lib/events";

/** An event from Google. Tapping it opens Google Calendar, since it can only be changed there. */
export function GoogleEventBox({ event, className, style, children }: { event: GoogleEvent; className?: string; style?: React.CSSProperties; children?: ReactNode }) {
  const box = cn("flex min-w-0 gap-1.5 overflow-hidden rounded-md border border-line bg-surface-muted text-text", className);
  const inside = <>
    <span aria-hidden="true" className="w-1 shrink-0 self-stretch rounded-full bg-text-subtle" style={event.color ? { backgroundColor: event.color } : undefined} />
    <span className="min-w-0 flex-1 truncate text-xs font-semibold">{event.title}</span>
    {children}
  </>;
  return event.url
    ? <a href={event.url} target="_blank" rel="noreferrer" aria-label={`${event.title}, from Google Calendar`} className={box} style={style}>{inside}</a>
    : <div className={box} style={style}>{inside}</div>;
}
