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

/** Native top-layer dialog: a bottom sheet on phones and centered on desktop. */
export function ResponsiveDialog({ open, onClose, title, children, footer, description, panelClassName, bodyClassName }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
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
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, [open]);
  if (!open) return null;
  // max-h-none: browsers cap a dialog a little shorter than our own limit, which cut the bottom off tall ones.
  return (
    <dialog ref={ref} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className={cn("fixed inset-x-0 top-auto bottom-[var(--sheet-bottom,0px)] m-0 max-h-none w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-surface p-0 text-text shadow-panel backdrop:bg-shade/35 sm:inset-0 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[440px] sm:rounded-xl", panelClassName)}>
      <div className="flex max-h-[min(calc(100dvh-1rem),var(--sheet-height,100dvh))] min-w-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <div className="min-w-0 flex-1"><h2 id={titleId} ref={titleRef} tabIndex={-1} className="break-words outline-none text-lg font-semibold">{title}</h2>{description && <p id={descriptionId} className="mt-1 break-words text-sm text-text-muted">{description}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surfaceMuted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-5 w-5" /></button>
        </header>
        <div className={cn("min-h-0 min-w-0 flex-1", bodyClassName ?? "overflow-y-auto overscroll-contain p-4")}>{children}</div>
        {footer ? <footer className="shrink-0 border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer> : <div aria-hidden="true" className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </dialog>
  );
}
