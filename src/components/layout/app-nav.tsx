"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { MobileNav } from "@/components/layout/mobile-nav";
import { MoreSheet } from "@/components/layout/more-sheet";
import { BesederLogo } from "@/components/ui/beseder-logo";
import { UserMenu } from "@/components/layout/user-menu";
import { useNavTabs, useWaitingPages } from "@/components/layout/use-nav-tabs";
import { NAV_PAGES } from "@/lib/nav-tabs";
import { HeavyThemeScene } from "@/components/layout/heavy-theme-scene";
import { LimonanaScene } from "@/components/layout/limonana-scene";
import { ShokoScene } from "@/components/layout/shoko-scene";
import { LichterScene } from "@/components/layout/lichter-scene";
import { ChallahScene } from "@/components/layout/challah-scene";
import { HavdalahScene } from "@/components/layout/havdalah-scene";
import { KiddushScene } from "@/components/layout/kiddush-scene";
import { PendingInvite } from "@/components/layout/pending-invite";
import { SeasonLandscape } from "@/components/layout/season-landscape";
import { openBuilder, useBuilderOpen } from "@/features/admin/lib/builder-open";
import { AppearanceModeToggle, AppearanceSheet, cycleAppearanceTheme } from "@/features/settings/components/appearance-editor";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { useHold } from "@/lib/use-hold";
import {
  loadCalendarPreferencesFromStorage,
} from "@/features/settings/lib/calendar-preferences";

// Only admins ever load it.
const ThemeBuilder = dynamic(() => import("@/features/admin/components/theme-builder").then(m => m.ThemeBuilder), { ssr: false });

/** pageBar: the page has a PageBar, so on phones this one scrolls away and leaves the top to it. */
export function AppNav({ maxWidthClassName = "max-w-[1360px]", pageBar = false }: { maxWidthClassName?: string; pageBar?: boolean } = {}) {
  const swipe=useRef<{x:number;y:number;id:number}|null>(null);
  const pathname = usePathname();
  const { data: session } = useSession();
  const userId = session?.user?.id, isAdmin = !!session?.user?.isAdmin;
  const { tabs, rest } = useNavTabs(userId), waiting = useWaitingPages(userId), building = useBuilderOpen();
  const [sheet, setSheet] = useState<"more" | "edit" | "appearance" | null>(null);
  // Holding the picture is a quick way to another theme. Its buttons keep their own.
  const holdPicture = useHold(() => { if (userId) setSheet("appearance"); }, { ignore: "a, button, input, select, textarea, .beseder-nav-actions" });

  // Start with SSR-safe href, hydrate from localStorage after mount
  const [calendarHref, setCalendarHref] = useState("/planner");
  useEffect(() => {
    if (!session?.user?.id) {
      setCalendarHref("/planner");
      return;
    }
    try {
      const prefs = loadCalendarPreferencesFromStorage(session.user.id);
      if (prefs?.defaultView) {
        setCalendarHref(`/planner?view=${prefs.defaultView}`);
        return;
      }
    } catch {
      // Ignore local preference parsing failures.
    }
    setCalendarHref("/planner");
  }, [session?.user?.id]);

  const here = (path: string) => pathname === path || pathname.startsWith(path + "/");
  const links = tabs.map(page => ({ page, href: page === "calendar" ? calendarHref : NAV_PAGES[page].path, label: NAV_PAGES[page].label, active: here(NAV_PAGES[page].path) }));
  const inMore = rest.some(page => here(NAV_PAGES[page].path));

  return (
    <>
    <PendingInvite />
    <nav aria-label="Main navigation" className={cn("top-0 z-40 border-b border-line/60 bg-surface/90 backdrop-blur-sm touch-pan-y", pageBar ? "relative md:sticky" : "sticky")} {...holdPicture}
      onTouchStart={e=>{if(e.touches.length!==1||(e.target instanceof Element&&e.target.closest("button,a,input,select,textarea,[role=button],[role=menuitem]"))){swipe.current=null;return;}const p=e.touches[0];swipe.current={x:p.clientX,y:p.clientY,id:p.identifier};}}
      onTouchCancel={()=>{swipe.current=null;}}
      onTouchEnd={e=>{const start=swipe.current;swipe.current=null;if(!start)return;const p=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(!p)return;const dx=p.clientX-start.x,dy=p.clientY-start.y;if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.5)cycleAppearanceTheme(dx<0?1:-1);}}>
    <div className="beseder-season-scene" aria-hidden="true"><span className="beseder-season-night"/><span className="beseder-season-sun"/><span className="beseder-season-moon"/><SeasonLandscape /><span className="beseder-season-motion"><i style={{"--x":"7%","--y":"20%","--gx":"50%","--glint":"0px","--duration":"19s","--delay":"-0s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"53%","--glint":"7px","--duration":"22s","--delay":"-3.1s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"56%","--glint":"14px","--duration":"25s","--delay":"-6.2s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"59%","--glint":"21px","--duration":"28s","--delay":"-9.3s"} as React.CSSProperties}/><i style={{"--x":"7%","--y":"20%","--gx":"62%","--glint":"0px","--duration":"31s","--delay":"-12.4s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"65%","--glint":"7px","--duration":"19s","--delay":"-15.5s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"68%","--glint":"14px","--duration":"22s","--delay":"-18.6s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"71%","--glint":"21px","--duration":"25s","--delay":"-21.7s"} as React.CSSProperties}/><i style={{"--x":"7%","--y":"20%","--gx":"74%","--glint":"0px","--duration":"28s","--delay":"-24.8s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"77%","--glint":"7px","--duration":"31s","--delay":"-27.900000000000002s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"80%","--glint":"14px","--duration":"19s","--delay":"-31s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"83%","--glint":"21px","--duration":"22s","--delay":"-34.1s"} as React.CSSProperties}/></span><span className="beseder-season-fade"/></div>
      <HeavyThemeScene />
      <LimonanaScene />
      <ShokoScene />
      <LichterScene />
      <ChallahScene />
      <HavdalahScene />
      <KiddushScene />
      <div className={cn("beseder-nav-row mx-auto flex flex-nowrap items-center gap-x-2 gap-y-1 px-4 py-1.5 md:flex-nowrap md:gap-6 md:px-8 md:py-3", maxWidthClassName)}>
        {/* Logo */}
        <div className="beseder-nav-brand flex shrink-0 items-center gap-2">
          <BesederLogo className="h-6 w-6" />
          <span className="text-base font-bold tracking-tight text-text">{siteConfig.name}</span>
        </div>

        {/* Nav links */}
        <div className="beseder-nav-links hidden min-w-0 items-center gap-1 md:flex">
          {links.map(({ page, href, label, active }) => (
              <Link
                key={page}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-medium transition-colors md:min-h-0 md:flex-none md:px-3 md:py-1.5",
                  active
                    ? "bg-brand/10 text-brand"
                    : "text-text-muted hover:bg-surfaceMuted hover:text-text",
                )}
              >
                {label}
              </Link>
          ))}
          <button type="button" aria-haspopup="dialog" aria-current={inMore ? "page" : undefined} onClick={() => setSheet("more")} className={cn("min-h-11 rounded-lg px-2 py-2 text-sm font-medium transition-colors md:min-h-0 md:px-3 md:py-1.5", inMore ? "bg-brand/10 text-brand" : "text-text-muted hover:bg-surfaceMuted hover:text-text")}>More</button>
        </div>

        <div className="beseder-header-art min-w-0 flex-1 self-stretch touch-pan-y" aria-hidden="true">
          <span className="beseder-night-sky" />
        </div>

        {/* User avatar + dropdown */}
        <div className="beseder-nav-actions flex shrink-0 items-center gap-2">
          <AppearanceModeToggle onHold={() => isAdmin ? openBuilder() : setSheet("appearance")} holdHint={isAdmin ? "the theme builder" : "themes"} />
          <UserMenu />
        </div>
      </div>
    </nav>
    <div className={cn("beseder-bloom-continuation", pageBar && "max-md:!relative max-md:!top-0")} aria-hidden="true">
      <span className="beseder-bloom-continuation-day" />
      <span className="beseder-bloom-continuation-night" />
    </div>
    <MobileNav links={links} waiting={waiting} inMore={inMore} onMore={() => setSheet("more")} onEdit={() => setSheet("edit")} />
    {userId && <MoreSheet userId={userId} open={sheet === "more" || sheet === "edit"} edit={sheet === "edit"} onClose={() => setSheet(null)} />}
    <AppearanceSheet open={sheet === "appearance"} onClose={() => setSheet(null)} />
    {isAdmin && building && <ThemeBuilder />}
    </>
  );
}

