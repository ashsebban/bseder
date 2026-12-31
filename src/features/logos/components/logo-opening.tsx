"use client";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { siteConfig } from "@/config/site";
import { isBare, openingFrom, openingMs, saysName, type LogoId } from "../lib/logo-choice";
import { LogoMark } from "./logo-mark";

const SHRINK = { duration: 620, easing: "cubic-bezier(.62,.02,.2,1)", fill: "forwards" } as const;

/** How to get something from where it is to where it belongs, by its middle. */
function wayTo(from: DOMRect, to: DOMRect | undefined, scale: number) {
  return to ? `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${to.top + to.height / 2 - (from.top + from.height / 2)}px) scale(${scale})` : "scale(.3)";
}
/** The logo is put together big, then it and the name shrink into their places in the header. A tap skips to the shrinking. */
export function LogoOpening({ logo, short, spot, name, onDone }: { logo: LogoId; short: boolean; spot: RefObject<HTMLElement | null>; name: RefObject<HTMLElement | null>; onDone: () => void }) {
  const mark = useRef<HTMLDivElement>(null), word = useRef<HTMLParagraphElement>(null), cover = useRef<HTMLDivElement>(null);
  const shrink = useRef(() => {}), done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  // This covers the page now, so the cover from before the app started can go.
  useLayoutEffect(() => { document.documentElement.removeAttribute("data-logo-cover"); }, []);
  useEffect(() => {
    let started = false;
    shrink.current = () => {
      if (started || !mark.current) return;
      started = true;
      const from = mark.current.getBoundingClientRect(), to = spot.current?.getBoundingClientRect(), toName = name.current?.getBoundingClientRect();
      if (word.current) word.current.animate({ transform: ["none", wayTo(word.current.getBoundingClientRect(), toName, 0.5)] }, { ...SHRINK, delay: 60 });
      cover.current?.animate({ opacity: [1, 0] }, { ...SHRINK, duration: 460, delay: 160 });
      mark.current.animate({ transform: ["none", wayTo(from, to, to ? to.width / from.width : 1)] }, { ...SHRINK, delay: 60 }).finished.then(() => done.current(), () => {});
    };
    const timer = setTimeout(() => shrink.current(), openingMs(logo, short));
    return () => clearTimeout(timer);
  }, [spot, name, logo, short]);
  return createPortal(
    <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5" aria-hidden="true" onClick={() => shrink.current()}>
      <div ref={cover} className="absolute inset-0 bg-canvas" />
      <div ref={mark} className="logo-arrive relative w-[min(46vw,200px)] will-change-transform"><LogoMark logo={logo} play from={openingFrom(logo, short)} bare={isBare(logo)} className="block w-full overflow-visible" /></div>
      {!saysName(logo) && <p ref={word} className="logo-word relative text-4xl font-bold tracking-tight text-text">{siteConfig.name}</p>}
    </div>, document.body);
}
