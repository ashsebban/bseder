"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  mobileSheet?: boolean;
}

export function Drawer({ open, onClose, title, subtitle, children, footer, mobileSheet }: DrawerProps) {
  const titleId = useId();
  // A closed drawer must not unlock another open overlay.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-40 bg-text/20 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Panel */}
      <div
        role="dialog"
        aria-labelledby={titleId}
        aria-modal={open ? true : undefined}
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed right-0 top-0 z-50 flex h-[100dvh] w-full max-w-md flex-col bg-surface transition-transform duration-300 ease-out",
          mobileSheet && "max-sm:top-auto max-sm:bottom-0 max-sm:h-auto max-sm:max-h-[92dvh] max-sm:max-w-none max-sm:rounded-t-3xl",
          // No shadow while closed: it would still fall on the edge of the page.
          open ? "translate-x-0 shadow-panel" : "translate-x-full",
        )}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line/60 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            {subtitle && (
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
                {subtitle}
              </p>
            )}
            <h2 id={titleId} className={cn("break-words text-xl font-bold tracking-tight text-text", subtitle && "mt-1")}>{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-muted transition hover:bg-surfaceMuted hover:text-text"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        {/* Footer */}
        {footer ? (
          <div className="shrink-0 border-t border-line/60 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-4">
            {footer}
          </div>
        ) : <div aria-hidden="true" className="shrink-0 pb-[env(safe-area-inset-bottom)]" />}
      </div>
    </>
  );
}
