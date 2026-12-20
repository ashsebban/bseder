"use client";

import Link from "next/link";
import { CalendarDays, Target, MapPin, Settings } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { BesederLogo } from "@/components/ui/beseder-logo";
import { UserMenu } from "@/components/layout/user-menu";
import { AvatiachScene } from "@/components/layout/avatiach-scene";
import { SababaScene } from "@/components/layout/sababa-scene";
import { LimonanaScene } from "@/components/layout/limonana-scene";
import { ShokoScene } from "@/components/layout/shoko-scene";
import { LichterScene } from "@/components/layout/lichter-scene";
import { ChallahScene } from "@/components/layout/challah-scene";
import { HavdalahScene } from "@/components/layout/havdalah-scene";
import { KiddushScene } from "@/components/layout/kiddush-scene";
import { FigScene } from "@/components/layout/fig-scene";
import { HarvestScene } from "@/components/layout/harvest-scene";
import { OrchardScene } from "@/components/layout/orchard-scene";
import { VineyardScene } from "@/components/layout/vineyard-scene";
import { SunriseScene } from "@/components/layout/sunrise-scene";
import { KochavimScene } from "@/components/layout/kochavim-scene";
import { SunMoonScene } from "@/components/layout/sun-moon-scene";
import { OhrScene } from "@/components/layout/ohr-scene";
import { SeasonLandscape } from "@/components/layout/season-landscape";
import { CreationScene } from "@/components/layout/creation-scene";
import { AppearanceModeToggle, cycleAppearanceTheme } from "@/features/settings/components/appearance-editor";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import {
  loadCalendarPreferencesFromStorage,
} from "@/features/settings/lib/calendar-preferences";

export function AppNav({ maxWidthClassName = "max-w-[1360px]" }: { maxWidthClassName?: string } = {}) {
  const swipe=useRef<{x:number;y:number;id:number}|null>(null);
  const pathname = usePathname();
  const { data: session } = useSession();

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

  const navLinks = [
    { href: calendarHref, base: "/planner", label: "Calendar" },
    { href: "/goals", base: "/goals", label: "Goals" },
    { href: "/shuls", base: "/shuls", label: "Shuls" },
    // Admin link — only rendered for admin users
    ...(session?.user?.isAdmin ? [{ href: "/admin", base: "/admin", label: "Admin" }] : []),
  ];

  const mobileLinks = [
    { href: calendarHref, base: "/planner", label: "Calendar", Icon: CalendarDays },
    { href: "/goals", base: "/goals", label: "Goals", Icon: Target },
    { href: "/shuls", base: "/shuls", label: "Shuls", Icon: MapPin },
    { href: "/settings", base: "/settings", label: "Settings", Icon: Settings },
  ];

  return (
    <>
    <nav aria-label="Main navigation" className="sticky top-0 z-40 border-b border-line/60 bg-surface/90 backdrop-blur-sm touch-pan-y"
      onTouchStart={e=>{if(e.touches.length!==1||(e.target instanceof Element&&e.target.closest("button,a,input,select,textarea,[role=button],[role=menuitem]"))){swipe.current=null;return;}const p=e.touches[0];swipe.current={x:p.clientX,y:p.clientY,id:p.identifier};}}
      onTouchCancel={()=>{swipe.current=null;}}
      onTouchEnd={e=>{const start=swipe.current;swipe.current=null;if(!start)return;const p=Array.from(e.changedTouches).find(t=>t.identifier===start.id);if(!p)return;const dx=p.clientX-start.x,dy=p.clientY-start.y;if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.5)cycleAppearanceTheme(dx<0?1:-1);}}>
    <div className="beseder-season-scene" aria-hidden="true"><span className="beseder-season-night"/><span className="beseder-season-sun"/><span className="beseder-season-moon"/><SeasonLandscape /><span className="beseder-season-motion"><i style={{"--x":"7%","--y":"20%","--gx":"50%","--glint":"0px","--duration":"19s","--delay":"-0s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"53%","--glint":"7px","--duration":"22s","--delay":"-3.1s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"56%","--glint":"14px","--duration":"25s","--delay":"-6.2s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"59%","--glint":"21px","--duration":"28s","--delay":"-9.3s"} as React.CSSProperties}/><i style={{"--x":"7%","--y":"20%","--gx":"62%","--glint":"0px","--duration":"31s","--delay":"-12.4s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"65%","--glint":"7px","--duration":"19s","--delay":"-15.5s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"68%","--glint":"14px","--duration":"22s","--delay":"-18.6s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"71%","--glint":"21px","--duration":"25s","--delay":"-21.7s"} as React.CSSProperties}/><i style={{"--x":"7%","--y":"20%","--gx":"74%","--glint":"0px","--duration":"28s","--delay":"-24.8s"} as React.CSSProperties}/><i style={{"--x":"79%","--y":"27%","--gx":"77%","--glint":"7px","--duration":"31s","--delay":"-27.900000000000002s"} as React.CSSProperties}/><i style={{"--x":"15%","--y":"34%","--gx":"80%","--glint":"14px","--duration":"19s","--delay":"-31s"} as React.CSSProperties}/><i style={{"--x":"73%","--y":"41%","--gx":"83%","--glint":"21px","--duration":"22s","--delay":"-34.1s"} as React.CSSProperties}/></span><span className="beseder-season-fade"/></div>
      <CreationScene />
      <OhrScene />
      <SunMoonScene />
      <KochavimScene />
      <SunriseScene />
      <VineyardScene />
      <OrchardScene />
      <HarvestScene />
      <FigScene />
      <AvatiachScene />
      <SababaScene />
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
          {navLinks.map(({ href, base, label }) => {
            const active = pathname === base || pathname.startsWith(base + "/");
            return (
              <Link
                key={base}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-medium transition-colors md:min-h-0 md:flex-none md:px-3 md:py-1.5",
                  active
                    ? "bg-brand/10 text-brand"
                    : "text-text-muted hover:bg-surface-muted hover:text-text",
                  // Admin link gets a subtle amber tint when active
                  base === "/admin" && active && "bg-amber-50 text-amber-700",
                  base === "/admin" && !active && "hover:bg-amber-50 hover:text-amber-700",
                )}
              >
                {label}
              </Link>
            );
          })}
        </div>

        <div className="beseder-header-art min-w-0 flex-1 self-stretch touch-pan-y" aria-hidden="true"

        />

        {/* User avatar + dropdown */}
        {session?.user?.isAdmin && <Link href="/admin" className="text-xs font-semibold text-brand md:hidden">Admin</Link>}
        <div className="beseder-nav-actions flex shrink-0 items-center gap-2">
          <AppearanceModeToggle />
          <UserMenu />
        </div>
      </div>
    </nav>
    <div className="beseder-bloom-continuation" aria-hidden="true">
      <span className="beseder-bloom-continuation-day" />
      <span className="beseder-bloom-continuation-night" />
    </div>
    <nav aria-label="Mobile navigation" className="beseder-mobile-nav fixed inset-x-0 bottom-0 z-[39] grid grid-cols-4 border-t border-line bg-white px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] shadow-[0_-2px_12px_rgba(20,31,58,0.035)] md:hidden">
      {mobileLinks.map(({ href, base, label, Icon }) => {
        const active = pathname === base || pathname.startsWith(base + "/");
        return <Link key={base} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold transition-colors", active ? "bg-brand-soft text-brand theme-active" : "text-text-muted")}>
          <Icon className="h-5 w-5" aria-hidden="true" />
          <span>{label}</span>
        </Link>;
      })}
    </nav>
    </>
  );
}
