"use client";

import { useEffect, useState } from "react";
import { NotebookPen, Quote as QuoteIcon, Sun } from "lucide-react";
import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { QuoteText } from "@/features/quotes/components/daily-quote";
import type { Quote } from "@/features/quotes/content/quotes";
import { ToolButton } from "@/components/ui/tool-row";
import { readNote } from "@/features/calendar/lib/day-notes";
import { NotesSheet } from "./day-scratchpad";

const SEEN = "beseder.quote-seen";
function seenQuote() { try { return localStorage.getItem(SEEN); } catch { return null; } }

function Ring({ share }: { share: number }) {
  const around = 2 * Math.PI * 8;
  return (
    <svg className="h-5 w-5 -rotate-90" viewBox="0 0 20 20" fill="none" strokeWidth="3" aria-hidden="true">
      <circle cx="10" cy="10" r="8" className="stroke-track" />
      {share > 0 && <circle cx="10" cy="10" r="8" className="stroke-progress" strokeLinecap="round" strokeDasharray={`${around * share} ${around}`} />}
    </svg>
  );
}

interface Props { isoDate: string; done: number; total: number; quote: Quote | null; showNotes: boolean; onGoals: () => void; onZmanim?: () => void }
/** Phones only: what used to be stacked above the timeline. Wider screens show it all beside the day. */
export function DayTools({ isoDate, done, total, quote, showNotes, onGoals, onZmanim }: Props) {
  const [open, setOpen] = useState<"quote" | "notes" | null>(null);
  const [marks, setMarks] = useState({ quote: false, notes: false });
  useEffect(() => { setMarks({ quote: !!quote && seenQuote() !== isoDate, notes: !!readNote(isoDate) }); }, [isoDate, quote, open]);
  function openQuote() {
    try { localStorage.setItem(SEEN, isoDate); } catch { /* The dot stays. */ }
    setOpen("quote");
  }
  return (
    <>
      <ToolButton label={`Goals ${done}/${total}`} name={`Goals, ${done} of ${total} done`} aria-haspopup="dialog" onClick={onGoals}><Ring share={total ? done / total : 0} /></ToolButton>
      {onZmanim && <ToolButton label="Zmanim" icon={Sun} aria-haspopup="dialog" onClick={onZmanim} />}
      {quote && <ToolButton label="Quote" icon={QuoteIcon} dot={marks.quote} name={marks.quote ? "Quote, not read yet" : "Quote"} aria-haspopup="dialog" onClick={openQuote} />}
      {showNotes && <ToolButton label="Notes" icon={NotebookPen} dot={marks.notes} name={marks.notes ? "Notes, something written" : "Notes"} aria-haspopup="dialog" onClick={() => setOpen("notes")} />}
      <ResponsiveDialog open={open === "quote" && !!quote} onClose={() => setOpen(null)} title="Today’s quote">{quote && <QuoteText quote={quote} />}</ResponsiveDialog>
      <NotesSheet isoDate={isoDate} open={open === "notes"} onClose={() => setOpen(null)} />
    </>
  );
}
