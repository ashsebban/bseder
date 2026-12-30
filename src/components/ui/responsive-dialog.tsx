"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  description?: string;
  panelClassName?: string;
  bodyClassName?: string;
}

/**
 * Native top-layer dialog: a bottom sheet on phones and centered on desktop.
 *
 * With a phone's keyboard open there is only about a third of the screen left. So the footer goes to the end of what
 * scrolls, the title bar gets shorter, and the box being typed in is kept in view. A sheet
 * with its own `bodyClassName` scrolls its own way. Use a page, not a sheet, for a long form.
 */
export function ResponsiveDialog({ open, onClose, title, children, footer, description, panelClassName, bodyClassName }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null), bodyRef = useRef<HTMLDivElement>(null);
  const ownBody = !!bodyClassName;
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
    // Start on the title. Starting on the X drew a box around it, as if it had been chosen.
    titleRef.current?.focus({ preventScroll: true });
    const viewport = window.visualViewport;
    const fit = () => {
      if (!viewport) return;
      dialog.style.setProperty("--sheet-height", Math.max(0, viewport.height - 16) + "px");
      dialog.style.setProperty("--sheet-bottom", Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px");
    };
    // Pinching to zoom makes the view smaller too, and isn't a keyboard.
    const hasKeyboard = () => !!viewport && window.innerHeight - viewport.height * viewport.scale > 120;
    const settle = () => {
      const sheet = sheetRef.current, body = bodyRef.current, on = hasKeyboard();
      if (ownBody || !sheet || !body || on === dialog.hasAttribute("data-typing")) return;
      // The whole sheet scrolls while typing, and only the middle otherwise. Carry the place over.
      const [from, to] = on ? [body, sheet] : [sheet, body], top = from.scrollTop;
      dialog.toggleAttribute("data-typing", on);
      to.scrollTop = top;
    };
    const showBox = () => {
      const sheet = sheetRef.current, box = document.activeElement;
      if (ownBody || !sheet || !hasKeyboard() || !box?.matches("input, textarea, select") || !sheet.contains(box)) return;
      const top = sheet.getBoundingClientRect().top + (sheet.firstElementChild?.clientHeight ?? 0) + 8, bottom = sheet.getBoundingClientRect().bottom - 8;
      const all = [box.closest("label"), box].filter(el => !!el).map(el => el.getBoundingClientRect());
      const at = all.find(r => r.height <= bottom - top) ?? all.at(-1)!;
      if (at.top < top) sheet.scrollTop += at.top - top;
      else if (at.bottom > bottom) sheet.scrollTop += Math.min(at.bottom - bottom, at.top - top);
    };
    // An iPhone slides the screen to the tapped box and back, and doesn't always say when it's done. So measure again for a while.
    let timers: ReturnType<typeof setTimeout>[] = [];
    const place = () => { fit(); settle(); showBox(); };
    const showSoon = () => { timers.forEach(clearTimeout); timers = [50, 200, 400, 700, 1100].map(ms => setTimeout(place, ms)); };
    const resized = () => { fit(); settle(); showSoon(); };
    // Someone moving it by hand is in charge.
    const stop = () => timers.forEach(clearTimeout);
    resized();
    dialog.addEventListener("focusin", showSoon);
    dialog.addEventListener("touchmove", stop, { passive: true });
    viewport?.addEventListener("resize", resized);
    viewport?.addEventListener("scroll", fit);
    window.addEventListener("scroll", fit);
    return () => {
      stop();
      dialog.removeEventListener("focusin", showSoon);
      dialog.removeEventListener("touchmove", stop);
      viewport?.removeEventListener("resize", resized);
      viewport?.removeEventListener("scroll", fit);
      window.removeEventListener("scroll", fit);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [open, ownBody]);
  if (!open) return null;
  // max-h-none: browsers cap a dialog a little shorter than our own limit, which cut the bottom off tall ones.
  return (
    <dialog ref={ref} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className={cn("group/sheet fixed inset-x-0 top-auto bottom-[var(--sheet-bottom,0px)] m-0 max-h-none w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-surface p-0 text-text shadow-panel backdrop:bg-shade/35 sm:inset-0 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[440px] sm:rounded-xl", panelClassName)}>
      <div ref={sheetRef} className="flex max-h-[min(calc(100dvh-1rem),var(--sheet-height,100dvh))] min-w-0 flex-col group-data-[typing]/sheet:overflow-y-auto group-data-[typing]/sheet:overscroll-contain">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2 group-data-[typing]/sheet:sticky group-data-[typing]/sheet:top-0 group-data-[typing]/sheet:z-10 group-data-[typing]/sheet:py-0">
          <div className="min-w-0 flex-1"><h2 id={titleId} ref={titleRef} tabIndex={-1} className="break-words outline-none text-lg font-semibold">{title}</h2>{description && <p id={descriptionId} className="mt-1 break-words text-sm text-text-muted">{description}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surfaceMuted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-5 w-5" /></button>
        </header>
        <div ref={bodyRef} className={cn("min-h-0 min-w-0 flex-1", bodyClassName ?? "overflow-y-auto overscroll-contain p-4 group-data-[typing]/sheet:flex-none group-data-[typing]/sheet:overflow-visible")}>{children}</div>
        {footer ? <footer className="shrink-0 border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer> : <div aria-hidden="true" className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </dialog>
  );
}
