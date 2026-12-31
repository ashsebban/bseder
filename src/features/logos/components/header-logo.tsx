"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { BesederLogo } from "@/components/ui/beseder-logo";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { useHold } from "@/lib/use-hold";
import { isBare, logoChoice, onPlayOpening, openingFrom, openingMs, saysName, seenToday, useLogoChoice } from "../lib/logo-choice";

// Loaded only on a device that is trying a logo.
const LogoMark = dynamic(() => import("./logo-mark").then(m => m.LogoMark), { ssr: false });
const LogoOpening = dynamic(() => import("./logo-opening").then(m => m.LogoOpening), { ssr: false });
const LogoSheet = dynamic(() => import("./logo-sheet").then(m => m.LogoSheet), { ssr: false });

// Once each time the app is opened, not on every page.
let played = false;
/** How long the name stays out before it goes back behind the logo by itself. */
const NAME_MS = 2600;

export function HeaderLogo({ isAdmin }: { isAdmin: boolean }) {
  const { logo, opening } = useLogoChoice();
  const [choosing, setChoosing] = useState(false), [playing, setPlaying] = useState(0), [short, setShort] = useState(false);
  const spot = useRef<HTMLSpanElement>(null), name = useRef<HTMLSpanElement>(null), [named, setNamed] = useState(0);
  // After an opening the name stays a moment too, so you see where it went.
  const done = useCallback(() => { setPlaying(0); setNamed(Date.now()); }, []), hold = useHold(() => setChoosing(true));
  useEffect(() => {
    if (!named) return;
    const timer = setTimeout(() => setNamed(0), NAME_MS);
    return () => clearTimeout(timer);
  }, [named]);
  useEffect(() => {
    const play = (short = false) => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; setShort(short); setPlaying(Date.now()); };
    // Asked directly: on the very first drawing the hook doesn't know this device's choice yet.
    const saved = logoChoice();
    if (!played && saved.logo && saved.opening !== "off") play(seenToday());
    played = true;
    return onPlayOpening(() => play());
  }, []);
  const inHeader = !!playing && opening === "header", onScreen = !!playing && opening === "screen";
  useEffect(() => {
    if (!inHeader || !logo) return;
    const timer = setTimeout(done, openingMs(logo, short) + 450);
    return () => clearTimeout(timer);
  }, [inHeader, playing, short, done, logo]);

  const Tag = isAdmin ? "button" : "div", tap = isAdmin ? { type: "button" as const, "aria-label": "Try a logo", "aria-haspopup": "dialog" as const, onClick: () => setChoosing(true) } : {};
  const nameOut = !!named || onScreen;
  return <>
    {logo
      ? <div className="beseder-nav-mark pointer-events-none relative z-[2] mr-auto flex h-11 shrink-0 items-center">
          {/* Tap for the name, and hold to try another logo. The ones that already say the name have nothing to show, so a tap is for the other logos too. */}
          <button type="button" aria-label={siteConfig.name} title="Hold to try another logo" {...hold} onClick={() => saysName(logo) ? setChoosing(true) : setNamed(named ? 0 : Date.now())}
            className={cn("pointer-events-auto relative z-[1] block shrink-0 touch-manipulation select-none rounded-lg transition-transform duration-150 [-webkit-touch-callout:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand active:scale-95 motion-reduce:transition-none", isBare(logo) ? "h-14 w-14 origin-top" : "h-10 w-10", onScreen && "invisible")}>
            <span ref={spot} className="block h-full w-full"><LogoMark key={`${logo}-${inHeader ? playing : 0}`} logo={logo} play={inHeader} from={openingFrom(logo, short)} alive={!playing} bare={isBare(logo)} className="block h-full w-full overflow-visible" /></span>
          </button>
          {/* It waits behind the logo, so the picture in the header stays clear. */}
          {!saysName(logo) && <span ref={name} aria-hidden="true" className={cn("block [clip-path:inset(-8px_-24px_-8px_0)]", isBare(logo) ? "-ml-7" : "-ml-5", onScreen && "invisible")}>
            <span className={cn("block rounded-xl bg-surface/90 py-1 pr-3 text-lg font-bold leading-6 tracking-tight text-text motion-reduce:transition-none", isBare(logo) ? "pl-8" : "pl-7",
              nameOut ? "transition-[transform,visibility] duration-[420ms] ease-[cubic-bezier(.2,.9,.3,1.25)]" : "invisible -translate-x-full transition-[transform,visibility] duration-300 ease-[cubic-bezier(.5,0,.75,.4)]")}>{siteConfig.name}</span>
          </span>}
        </div>
      : <Tag {...tap} className="beseder-nav-brand flex shrink-0 items-center gap-2">
          <BesederLogo className="h-6 w-6" />
          <span className="text-base font-bold tracking-tight text-text">{siteConfig.name}</span>
        </Tag>}
    {onScreen && logo && <LogoOpening key={playing} logo={logo} short={short} spot={spot} name={name} onDone={done} />}
    {isAdmin && choosing && <LogoSheet open onClose={() => setChoosing(false)} />}
  </>;
}
