"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { BesederLogo } from "@/components/ui/beseder-logo";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { logoChoice, onPlayOpening, openingFrom, openingMs, seenToday, useLogoChoice } from "../lib/logo-choice";

// Loaded only on a device that is trying a logo.
const LogoMark = dynamic(() => import("./logo-mark").then(m => m.LogoMark), { ssr: false });
const LogoOpening = dynamic(() => import("./logo-opening").then(m => m.LogoOpening), { ssr: false });
const LogoSheet = dynamic(() => import("./logo-sheet").then(m => m.LogoSheet), { ssr: false });

// Once each time the app is opened, not on every page.
let played = false;

export function HeaderLogo({ isAdmin }: { isAdmin: boolean }) {
  const { logo, opening } = useLogoChoice();
  const [choosing, setChoosing] = useState(false), [playing, setPlaying] = useState(0), [short, setShort] = useState(false);
  const spot = useRef<HTMLSpanElement>(null), done = useCallback(() => setPlaying(0), []);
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
  return <>
    {logo
      ? <Tag {...tap} className="beseder-nav-mark relative z-[2] mr-auto flex h-11 shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <span ref={spot} className={cn("block h-10 w-10", onScreen && "invisible")}><LogoMark key={`${logo}-${inHeader ? playing : 0}`} logo={logo} play={inHeader} from={openingFrom(logo, short)} alive={!playing} className="block h-full w-full" /></span>
          {inHeader && <span key={playing} aria-hidden="true" style={{ "--wait": `${openingMs(logo, short)}ms` } as CSSProperties} className="logo-header-word pointer-events-none absolute left-full top-1/2 ml-2 whitespace-nowrap rounded-lg bg-surface/95 px-3 py-1 text-2xl font-bold tracking-tight text-text">{siteConfig.name}</span>}
        </Tag>
      : <Tag {...tap} className="beseder-nav-brand flex shrink-0 items-center gap-2">
          <BesederLogo className="h-6 w-6" />
          <span className="text-base font-bold tracking-tight text-text">{siteConfig.name}</span>
        </Tag>}
    {onScreen && logo && <LogoOpening key={playing} logo={logo} short={short} spot={spot} onDone={done} />}
    {isAdmin && choosing && <LogoSheet open onClose={() => setChoosing(false)} />}
  </>;
}
