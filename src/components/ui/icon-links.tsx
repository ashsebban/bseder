import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface IconLink { label: string; /** A longer name, for someone who can't see the icon. */ name?: string; icon: LucideIcon; href?: string; onClick?: () => void; /** It is on, such as a star. */ on?: boolean; /** Opens in a new tab. */ outside?: boolean; className?: string }

/** What you can do with the thing on this page, in one row: call, directions, send. One without a link or an action is left out. `tiles` is for a page about one person or one recipe. */
export function IconLinks({ links, tiles }: { links: IconLink[]; tiles?: boolean }) {
  const look = cn("flex min-w-0 flex-1 flex-col items-center justify-center text-center text-xs font-semibold leading-tight text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", tiles ? "min-h-16 gap-1.5 rounded-xl bg-surfaceMuted" : "min-h-14 gap-1 rounded-lg hover:bg-brand-soft");
  return (
    <div className={cn("flex", tiles && "gap-1.5")}>
      {links.map(({ label, name, icon: Icon, href, onClick, on, outside, className }) => {
        const inside = <><Icon className={cn("h-5 w-5", on && "fill-current")} aria-hidden="true" />{label}</>;
        if (href) return <a key={label} href={href} aria-label={name} {...(outside ? { target: "_blank", rel: "noreferrer" } : {})} className={cn(look, className)}>{inside}</a>;
        return onClick && <button key={label} type="button" aria-label={name} aria-pressed={on} onClick={onClick} className={cn(look, className)}>{inside}</button>;
      })}
    </div>
  );
}
