"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Native top-layer dialog: a bottom sheet on phones and centered on desktop. */
export function ResponsiveDialog({ open, onClose, title, children, footer }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) dialog.showModal();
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
  return (
    <dialog ref={ref} aria-labelledby={titleId}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-x-0 top-auto bottom-[var(--sheet-bottom,0px)] m-0 w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-white p-0 text-text shadow-panel backdrop:bg-slate-900/35 sm:inset-0 sm:m-auto sm:w-[min(440px,calc(100%-2rem))] sm:rounded-xl">
      <div className="flex max-h-[min(calc(100dvh-1rem),var(--sheet-height,100dvh))] min-w-0 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <h2 id={titleId} className="min-w-0 break-words text-lg font-semibold">{title}</h2>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-5 w-5" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        {footer ? <footer className="shrink-0 border-t border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer> : <div aria-hidden="true" className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </dialog>
  );
}
