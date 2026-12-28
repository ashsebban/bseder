import type { LucideIcon } from "lucide-react";

export interface IconLink { label: string; icon: LucideIcon; href?: string; onClick?: () => void; /** Opens in a new tab. */ outside?: boolean; className?: string }

/** The small row under a place: directions, call, website. One without a link or an action is left out. */
export function IconLinks({ links }: { links: IconLink[] }) {
  const look = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs font-semibold text-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ";
  return (
    <div className="flex">
      {links.map(({ label, icon: Icon, href, onClick, outside, className = "" }) => {
        const inside = <><Icon className="h-5 w-5" aria-hidden="true" />{label}</>;
        if (href) return <a key={label} href={href} {...(outside ? { target: "_blank", rel: "noreferrer" } : {})} className={look + className}>{inside}</a>;
        return onClick && <button key={label} type="button" onClick={onClick} className={look + className}>{inside}</button>;
      })}
    </div>
  );
}
