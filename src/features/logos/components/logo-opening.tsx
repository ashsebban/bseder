"use client";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { siteConfig } from "@/config/site";
import { openingFrom, openingMs, type LogoId } from "../lib/logo-choice";
import { LogoMark } from "./logo-mark";

const SHRINK = { duration: 620, easing: "cubic-bezier(.62,.02,.2,1)", fill: "forwards" } as const;

/** The logo is put together big, then shrinks into its place in the header. A tap skips to the shrinking. */
export function LogoOpening({ logo, short, spot, onDone }: { logo: LogoId; short: boolean; spot: RefObject<HTMLElement | null>; onDone: () => void }) {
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
      const from = mark.current.getBoundingClientRect(), to = spot.current?.getBoundingClientRect();
      const x = to ? to.left + to.width / 2 - (from.left + from.width / 2) : 0, y = to ? to.top + to.height / 2 - (from.top + from.height / 2) : 0;
      word.current?.animate({ opacity: [1, 0], transform: ["none", "translateY(-90px) scale(.3)"] }, { ...SHRINK, duration: 340 });
      cover.current?.animate({ opacity: [1, 0] }, { ...SHRINK, duration: 460, delay: 160 });
      mark.current.animate({ transform: ["none", `translate(${x}px, ${y}px) scale(${to ? to.width / from.width : 0.3})`] }, { ...SHRINK, delay: 60 }).finished.then(() => done.current(), () => {});
    };
    const timer = setTimeout(() => shrink.current(), openingMs(logo, short));
    return () => clearTimeout(timer);
  }, [spot, logo, short]);
  return createPortal(
    <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5" aria-hidden="true" onClick={() => shrink.current()}>
      <div ref={cover} className="absolute inset-0 bg-canvas" />
      <div ref={mark} className="logo-arrive relative w-[min(46vw,200px)] will-change-transform"><LogoMark logo={logo} play from={openingFrom(logo, short)} className="block w-full" /></div>
      {/* These two already say the name. */}
      {logo !== "be-seder" && logo !== "big-be" && <p ref={word} className="logo-word relative text-4xl font-bold tracking-tight text-text">{siteConfig.name}</p>}
    </div>, document.body);
}
