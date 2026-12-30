"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

export interface TickItem { id: string; text: string; done: boolean; /** Can't be removed. */ fixed?: boolean; /** Shown under it. */ more?: ReactNode; /** A small control beside the X. */ action?: ReactNode; /** Someone else just added or changed it. */ fresh?: boolean }

/**
 * Things to tick off: getting ready for Shabbos, a menu, shopping, the admin's to-dos.
 * With onRename, the box ticks and the words open for editing. Without it, the whole line ticks.
 */
export function TickList({ items, onToggle, onRename, onRemove }: { items: TickItem[]; onToggle: (id: string) => void; onRename?: (id: string, text: string) => void; onRemove?: (id: string) => void }) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!items.length) return null;
  return (
    <ul className="divide-y divide-line/60">
      {items.map(({ id, text, done, fixed, more, action, fresh }) => (
        <li key={id} data-row className={cn("transition-colors duration-700 motion-reduce:transition-none", fresh && "rounded-lg bg-info/15")}>
          <div className="flex items-start">
            <label className={cn("flex min-h-12 cursor-pointer items-start gap-3 py-3 text-base leading-6", onRename ? "-ms-2 shrink-0 pe-3 ps-2" : "min-w-0 flex-1")}>
              <input type="checkbox" aria-label={text} checked={done} onChange={() => onToggle(id)} className="peer sr-only" />
              <span aria-hidden="true" className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-brand", done ? "border-success bg-success text-onSuccess" : "border-line-strong")}>{done && <Check className="h-4 w-4" />}</span>
              {!onRename && <span className={cn("min-w-0 break-words", done ? "text-text-muted line-through" : "text-text")}>{text}</span>}
            </label>
            {onRename && (editing === id
              ? <Rename text={text} onDone={next => { setEditing(null); if (next && next !== text) onRename(id, next); }} />
              : <button type="button" title="Edit" onClick={() => setEditing(id)} className={cn("min-h-12 min-w-0 flex-1 break-words rounded-lg py-3 text-left text-base leading-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand", done ? "text-text-muted line-through" : "text-text")}>{text}</button>)}
            {action}
            {onRemove && !fixed && <RemoveButton what={text} onClick={() => onRemove(id)} />}
          </div>
          {more && <div className="pb-2 ps-9">{more}</div>}
        </li>
      ))}
    </ul>
  );
}

/** Enter or tapping away keeps the change. Escape, or leaving it empty, puts the old words back. */
function Rename({ text, onDone }: { text: string; onDone: (next: string | null) => void }) {
  const [next, setNext] = useState(text);
  const ended = useRef(false);
  const end = (value: string | null) => { if (!ended.current) { ended.current = true; onDone(value); } };
  return (
    <form className="min-w-0 flex-1 py-0.5" onSubmit={e => { e.preventDefault(); end(next.trim()); }}>
      <input autoFocus aria-label={`Edit ${text}`} maxLength={120} enterKeyHint="done" value={next} onChange={e => setNext(e.target.value)} onBlur={() => end(next.trim())} onKeyDown={e => { if (e.key === "Escape") end(null); }}
        className="-ms-2 min-h-11 w-full rounded-lg border border-brand bg-surface px-2 text-base text-text focus:outline-none focus:ring-2 focus:ring-brand" />
    </form>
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
