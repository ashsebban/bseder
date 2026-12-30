"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarCheck, X } from "lucide-react";

/** Something was put on the calendar. Every page says it with this, so it always looks the same. */
export interface CalendarToast {
  /** "Mincha · Ohab Zedek" */
  what: string;
  /** "Wed, Dec 30 at 1:15pm" */
  when: string;
  /** It took the place of another plan. */
  switched?: boolean;
  date: string;
  assignmentId: string;
}
/** Something was taken off a list, and can be put back. */
interface UndoToast { removed: string; undo: () => void }
type Toast = CalendarToast | UndoToast;
const ToastContext = createContext<((toast: Toast | null) => void) | null>(null);

export function useCalendarToast(): (toast: CalendarToast) => void {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useCalendarToast must be inside ToastProvider");
  return show;
}
/** Says something was removed, with Undo. It goes away with the list it was on. */
export function useUndo(): (removed: string, undo: () => void) => void {
  const show = useContext(ToastContext), used = useRef(false);
  useEffect(() => () => { if (used.current) show?.(null); }, [show]);
  return useCallback((removed, undo) => { used.current = true; show?.({ removed, undo }); }, [show]);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  // A new one takes the old one's place, so they never pile up.
  const show = useCallback((next: Toast | null) => setToast(next && { ...next }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 10000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[2000] md:inset-x-auto md:bottom-4 md:right-4 md:w-96">
        {toast && "undo" in toast ? (
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line bg-surface py-1 pl-4 pr-2 text-text shadow-panel">
            <p className="line-clamp-2 min-w-0 flex-1 text-sm">Removed {toast.removed}</p>
            <button type="button" onClick={() => { toast.undo(); setToast(null); }} className="min-h-11 shrink-0 rounded-lg px-3 text-base font-bold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Undo</button>
          </div>
        ) : toast && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-line bg-surface py-2 pl-4 pr-1 text-text shadow-panel">
            <CalendarCheck className="h-6 w-6 shrink-0 text-success" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.switched ? "Switched on your calendar" : "Added to your calendar"}</p>
              <p className="line-clamp-2 text-xs text-text-muted">{toast.what}</p>
              <p className="text-xs text-text-muted">{toast.when}</p>
            </div>
            <Link href={`/planner?view=day&date=${encodeURIComponent(toast.date)}&focus=${encodeURIComponent(toast.assignmentId)}`} onClick={() => setToast(null)}
              className="flex min-h-11 shrink-0 items-center rounded-lg px-2 text-sm font-semibold text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">See it</Link>
            <button type="button" aria-label="Close message" onClick={() => setToast(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
