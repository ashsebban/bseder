"use client";

import { useEffect, useRef } from "react";
import { CalendarDays, ChevronRight, Clock, Plus, Target, X } from "lucide-react";

type AddAction = "task" | "goal" | "schedule";
type Props = { date: Date; hasUnscheduled: boolean; onClose: () => void; onChoose: (action: AddAction) => void };

export function MobileAddMenu({ date, hasUnscheduled, onClose, onChoose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => { if (dialog.open) dialog.close(); document.body.style.overflow = previousOverflow; };
  }, []);
  const actions = [
    { id: "task" as const, title: "New task", description: "Create a one-off task, with or without a time.", Icon: Plus, disabled: false },
    { id: "goal" as const, title: "Plan a goal", description: "Choose from your existing goal library.", Icon: Target, disabled: false },
    { id: "schedule" as const, title: "Schedule a task", description: hasUnscheduled ? "Give a checklist item a start time." : "No unscheduled checklist items for this date.", Icon: Clock, disabled: !hasUnscheduled },
  ];
  return (
    <dialog ref={ref} aria-labelledby="mobile-add-title"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-white p-0 text-text shadow-xl backdrop:bg-slate-900/35">
      <div className="flex max-h-[85dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
          <div><h2 id="mobile-add-title" className="text-lg font-bold">Add to calendar</h2><p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted"><CalendarDays className="h-4 w-4 text-brand" aria-hidden="true"/>{date.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"})}</p></div>
          <button type="button" autoFocus aria-label="Close add menu" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-lg text-text-muted"><X className="h-5 w-5"/></button>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {actions.map(({id,title,description,Icon,disabled}) => (
            <button key={id} type="button" disabled={disabled} onClick={()=>onChoose(id)} className="flex min-h-[70px] w-full items-center gap-3 border-b border-line/60 py-2 text-left last:border-b-0 disabled:opacity-50">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="h-5 w-5" aria-hidden="true"/></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs leading-snug text-text-muted">{description}</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true"/>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
