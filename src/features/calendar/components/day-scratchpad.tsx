"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Delete } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import { dayText } from "@/lib/date";
import { readNote, savedNotes, writeNote, type SavedNote } from "@/features/calendar/lib/day-notes";

const HEBREW_ROWS = ["אבגדהוזחטי", "כלמנסעפצקר", "שתךםןףץ׳״–"];

function useDayNote(isoDate: string) {
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => { setText(readNote(isoDate)); setFailed(false); }, [isoDate]);
  return { text, failed, change: (next: string) => { setText(next); setFailed(!writeNote(isoDate, next)); } };
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <Button variant="ghost" size="sm" disabled={!text.trim()} className="gap-1.5" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}>
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? "Copied" : "Copy"}
    </Button>
  );
}

/** Whether the first letter is Hebrew, which is how the browser picks the side too. */
const startsRtl = (text: string) => /[\u0590-\u05FF]/.test(/\p{L}/u.exec(text)?.[0] ?? "");

/** The ruled page. All of it is the text box, so a tap anywhere starts writing. Hebrew runs right to left by itself. */
function Paper({ text, change, className, inputRef }: { text: string; change: (text: string) => void; className?: string; inputRef?: React.Ref<HTMLTextAreaElement> }) {
  return (
    <textarea ref={inputRef} value={text} onChange={e => change(e.target.value)} dir="auto" data-rtl={startsRtl(text) || undefined} spellCheck aria-label="Daily notes" placeholder="Start writing…"
      className={cn("beseder-note-paper block w-full resize-none rounded-lg focus:outline-none", className)} />
  );
}

/** Beside the day on a computer. */
export function DayScratchpad({ isoDate, className }: { isoDate: string; className?: string }) {
  const { text, failed, change } = useDayNote(isoDate);
  const [letters, setLetters] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  function type(replacement: string, back = 0) {
    const el = input.current;
    if (!el) return;
    const end = el.selectionEnd, start = el.selectionStart === end ? Math.max(0, end - back) : el.selectionStart;
    change(text.slice(0, start) + replacement + text.slice(end));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + replacement.length, start + replacement.length); });
  }
  const key = "flex h-9 min-w-0 items-center justify-center rounded-lg border border-line bg-surface text-sm text-text hover:bg-brand-soft";
  return (
    <section aria-label="Notes" className={cn("flex flex-col gap-2 rounded-2xl border border-line bg-surface p-2", className)}>
      <div className="flex items-center gap-1 ps-2">
        <h2 className="flex-1 text-sm font-semibold text-text">Notes</h2>
        <Button variant="ghost" size="sm" aria-expanded={letters} aria-label="Hebrew letters" title="Hebrew letters" onClick={() => setLetters(v => !v)}>א</Button>
        <CopyButton text={text} />
      </div>
      {letters && (
        <div dir="rtl" className="space-y-1" onMouseDown={e => e.preventDefault()}>
          {HEBREW_ROWS.map(row => <div key={row} className="grid grid-cols-10 gap-0.5">{[...row].map(char => <button key={char} type="button" lang="he" onClick={() => type(char)} className={key}>{char}</button>)}</div>)}
          <div className="flex gap-0.5"><button type="button" onClick={() => type(" ")} className={cn(key, "flex-1")}>Space</button><button type="button" aria-label="Delete a letter" onClick={() => type("", 1)} className={cn(key, "w-14")}><Delete className="h-4 w-4" aria-hidden="true" /></button></div>
        </div>
      )}
      <Paper inputRef={input} text={text} change={change} className="min-h-[220px] flex-1" />
      {failed && <p role="alert" className="px-2 pb-1 text-xs text-destructive">This note couldn’t be saved on this device.</p>}
    </section>
  );
}

/** On a phone: nearly the whole screen, and a list of the other days you wrote on. */
export function NotesSheet({ isoDate, open, onClose }: { isoDate: string; open: boolean; onClose: () => void }) {
  const [day, setDay] = useState(isoDate);
  const [list, setList] = useState<SavedNote[] | null>(null);
  const { text, failed, change } = useDayNote(day);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!open) return;
    setDay(isoDate);
    setList(null);
    // An empty page is for writing, so the keyboard comes up. A full one is for reading first.
    if (!readNote(isoDate)) input.current?.focus();
  }, [open, isoDate]);
  const footer = list ? undefined : (
    <div className="flex items-center gap-1">
      <p role="status" className={cn("min-w-0 flex-1 text-xs", failed ? "text-destructive" : "text-text-muted")}>{failed ? "Couldn’t save on this device." : "Saved on this phone"}</p>
      <CopyButton text={text} />
      <Button variant="secondary" size="sm" onClick={() => setList(savedNotes())}>All notes</Button>
    </div>
  );
  return (
    <ResponsiveDialog open={open} onClose={onClose} title={list ? "All notes" : "Notes"} description={list ? undefined : dayText(day)} footer={footer} bodyClassName="flex basis-[80dvh] flex-col p-3">
      {list ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <Button variant="ghost" size="sm" className="gap-1" onClick={() => setList(null)}><ChevronLeft className="h-4 w-4" aria-hidden="true" />Back to {dayText(day)}</Button>
          {list.length ? (
            <ul className="divide-y divide-line/60">
              {list.map(note => (
                <li key={note.date}><button type="button" onClick={() => { setDay(note.date); setList(null); }} className="flex min-h-14 w-full items-center gap-3 px-2 py-2 text-left">
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-text">{dayText(note.date)}</span><span dir="auto" className="block truncate text-sm text-text-muted">{note.firstLine}</span></span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
                </button></li>
              ))}
            </ul>
          ) : <p className="px-2 py-4 text-sm text-text-muted">Nothing written yet. Each day has its own page.</p>}
        </div>
      ) : <Paper inputRef={input} text={text} change={change} className="min-h-0 flex-1" />}
    </ResponsiveDialog>
  );
}
