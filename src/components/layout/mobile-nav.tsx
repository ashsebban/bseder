"use client";

import Link from "next/link";
import { Ellipsis } from "lucide-react";
import { WaitingDot, WaitingWords } from "@/components/layout/more-sheet";
import { NAV_ICONS } from "@/components/layout/use-nav-tabs";
import { cn } from "@/lib/cn";
import type { NavPage } from "@/lib/nav-tabs";
import { useHold } from "@/lib/use-hold";

const spot = "flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold transition-colors";
const look = (active: boolean) => cn(spot, active ? "bg-brand-soft text-brand theme-active" : "text-text-muted");

interface Props { links: { page: NavPage; href: string; label: string; active: boolean }[]; waiting: ReadonlySet<NavPage>; /** The page showing now is one of the ones under More. */ inMore: boolean; onMore: () => void; onEdit: () => void }
/** The menu at the bottom of a phone: four pages, and More. Holding it is a shortcut to rearranging it. */
export function MobileNav({ links, waiting, inMore, onMore, onEdit }: Props) {
  const hold = useHold(onEdit), shown = new Set(links.map(l => l.page)), moreWaits = [...waiting].some(p => !shown.has(p));
  return (
    <nav aria-label="Mobile navigation" {...hold} onDragStart={e => e.preventDefault()}
      className="beseder-mobile-nav fixed inset-x-0 bottom-0 z-[39] grid select-none grid-cols-5 border-t border-line bg-surface px-2 pb-[calc(0.25rem+env(safe-area-inset-bottom))] pt-1 shadow-[0_-2px_12px_rgba(20,31,58,0.035)] [-webkit-touch-callout:none] md:hidden">
      {links.map(({ page, href, label, active }) => {
        const Icon = NAV_ICONS[page];
        return <Link key={page} href={href} aria-current={active ? "page" : undefined} className={look(active)}><span className="relative"><Icon className="h-5 w-5" aria-hidden="true" />{waiting.has(page) && <WaitingDot />}</span><span className="max-w-full truncate">{label}</span>{waiting.has(page) && <WaitingWords />}</Link>;
      })}
      <button type="button" aria-haspopup="dialog" aria-current={inMore ? "page" : undefined} onClick={onMore} className={look(inMore)}>
        <span className="relative"><Ellipsis className="h-5 w-5" aria-hidden="true" />{moreWaits && <WaitingDot />}</span><span>More</span>{moreWaits && <WaitingWords />}
      </button>
    </nav>
  );
}
