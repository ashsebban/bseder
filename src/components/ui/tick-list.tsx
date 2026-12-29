"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export interface TickItem { id: string; text: string; done: boolean; /** Can't be removed. */ fixed?: boolean; /** Shown under it. */ more?: ReactNode; /** A small control beside the X. */ action?: ReactNode; /** Someone else just added or changed it. */ fresh?: boolean }

/** Things to tick off: getting ready for Shabbos, a menu, shopping, the admin's to-dos. */
export function TickList({ items, onToggle, onRemove }: { items: TickItem[]; onToggle: (id: string) => void; onRemove?: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <ul className="divide-y divide-line/60">
      {items.map(({ id, text, done, fixed, more, action, fresh }) => (
        <li key={id} className={cn("transition-colors duration-700 motion-reduce:transition-none", fresh && "rounded-lg bg-info/15")}>
          <div className="flex items-start">
            <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-start gap-3 py-3 text-base leading-6">
              <input type="checkbox" checked={done} onChange={() => onToggle(id)} className="peer sr-only" />
              <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", done ? "border-success bg-success text-onSuccess" : "border-line-strong")}>{done && <Check className="h-4 w-4" />}</span>
              <span className={cn("min-w-0 break-words", done ? "text-text-muted line-through" : "text-text")}>{text}</span>
            </label>
            {action}
            {onRemove && !fixed && <RemoveButton what={text} onClick={() => onRemove(id)} />}
          </div>
          {more && <div className="pb-2 ps-9">{more}</div>}
        </li>
      ))}
    </ul>
  );
}

export function RemoveButton({ what, onClick }: { what: string; onClick: () => void }) {
  return <button type="button" aria-label={`Remove ${what}`} onClick={onClick} className="-mr-3 flex h-12 w-11 shrink-0 items-center justify-center rounded-lg text-text-muted hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><X className="h-4 w-4" aria-hidden="true" /></button>;
}

interface AddBoxProps { label: string; placeholder: string; maxLength?: number; full?: boolean; /** Answer false if it wasn't saved, and the words stay in the box. */ onAdd: (text: string) => void | Promise<boolean> }
export function AddBox({ label, placeholder, maxLength = 120, full, onAdd }: AddBoxProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  if (full) return <p className="mt-2 text-sm text-text-muted">This list is full.</p>;
  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    const saving = onAdd(value);
    if (!saving) return setText("");
    setBusy(true);
    if (await saving) setText("");
    setBusy(false);
  }
  return (
    <form className="mt-2 flex gap-2" onSubmit={submit}>
      <input aria-label={label} placeholder={placeholder} maxLength={maxLength} enterKeyHint="done" value={text} onChange={e => setText(e.target.value)}
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base text-text placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-brand" />
      <Button type="submit" variant="secondary" size="sm" disabled={!text.trim() || busy}>Add</Button>
    </form>
  );
}

/** A quieter AddBox, for a line inside a list. The Add button comes once there is something to add, and leaving the line adds it too. */
export function AddLine({ label, placeholder, maxLength = 120, autoFocus, icon, onAdd, onLeave }: { label: string; placeholder: string; maxLength?: number; autoFocus?: boolean; icon?: ReactNode; onAdd: (text: string) => void; /** They left it empty. */ onLeave?: () => void }) {
  const [text, setText] = useState("");
  function add() { const value = text.trim(); if (value) { onAdd(value); setText(""); } }
  return (
    <form className="flex min-h-12 items-center gap-2" onSubmit={e => { e.preventDefault(); add(); }} onBlur={e => { if (e.currentTarget.contains(e.relatedTarget)) return; add(); onLeave?.(); }}>
      {icon}
      <input aria-label={label} placeholder={placeholder} maxLength={maxLength} autoFocus={autoFocus} enterKeyHint="done" value={text} onChange={e => setText(e.target.value)}
        className="min-h-11 min-w-0 flex-1 rounded-lg bg-transparent text-base text-text placeholder:text-text-muted focus:outline-none" />
      {text.trim() && <Button type="submit" size="sm">Add</Button>}
    </form>
  );
}
